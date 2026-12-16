// Steckbrief für jedes Wesen, vom Einzeller bis zur Königin: wer es ist, was es gerade tut, wie sein Tag aussieht, was es denkt und wen es kennt.
// Jeder Abschnitt merkt sich seinen Stand und wird nur neu gezeichnet, wenn sich etwas geändert hat. So bleiben Fokus und Rollstand erhalten.
import { gedanke } from '../sim/seele.js';
import { TATEN } from '../sim/volk.js';
import { pole, leiste, spanne, stelle, danach, FARBEN, artName, alterText, taetig, portrait } from './person.js';
import { rufname, meinungen } from '../sim/persoenlichkeit.js';
import { tagesplan, beschaeftigung, uhr, uhrText, tag } from '../sim/tagesablauf.js';
import { beziehungsBlatt, beziehungsStatus, vorhabenText, finde } from '../sim/beziehungen.js';
import { rollenName, voller, wesenText, staat, wunschStaat, STAATEN } from '../sim/simulation.js';
import { GEN_NAMEN } from '../sim/leben.js';
import { EIN, VERDECKT, AUS, K_EIN, K_VERDECKT, K_AUS } from '../sim/gehirn.js';
import { M_EIN, M_VERD, M_AUS } from '../sim/nachher.js';

const TATEN_KURZ = TATEN.map((t) => t.split(' ')[0]), el = (t, k, text) => { const e = document.createElement(t); if (k) e.className = k; if (text !== undefined) e.textContent = text; return e; }, prozent = (x) => Math.round(x * 100);
const knopf = (text, fn, k) => { const b = el('button', k, text); b.type = 'button'; b.onclick = fn; return b; };
const balken = (name, w, f) => { const z = el('span', 'balken', name), u = el('u'); u.style.setProperty('--w', prozent(Math.min(1, w))); if (f) u.style.setProperty('--f', f); z.append(u); return z; };

export class Steckbrief {
  // wege: { zu(w) hinfliegen, weg() schließen, sprich(w), stamm(id), denkt(w) denkt gerade die Sprach-KI }
  constructor(wurzel, wege) { this.el = wurzel; this.wege = wege; this.id = null; this.teil = {}; this.stand = {}; this.uhr = 0; }
  leer() { this.id = null; this.el.replaceChildren(); this.teil = {}; this.stand = {}; }
  // Abschnitt neu füllen, wenn sich der Stand geändert hat. Wer mit der Tastatur darin steht, bleibt dort
  _neu(name, stand, bau, danach) {
    if (this.stand[name] === stand) return; this.stand[name] = stand; const t = this.teil[name], a = document.activeElement, i = a && t.contains(a) ? [...t.querySelectorAll('button')].indexOf(a) : -1, l = bau(); t.replaceChildren(...l); danach?.(t); t.hidden = !l.length; if (i >= 0) (t.querySelectorAll('button')[i] || this.el.querySelector('header button')).focus({ preventScroll: true });
  }
  _geruest(w, v) {
    const E = this.el; this.leer(); this.id = w.id; const kopf = el('header'), zu = knopf('×', this.wege.weg); zu.setAttribute('aria-label', 'Schließen'); this.titel = el('h3'); this.unter = el('span'); const t = el('div'); t.append(this.titel, this.unter); kopf.append(t, zu);
    for (const n of ['jetzt', 'plan', 'text', 'art', 'ziel', 'mag', 'meinung', 'bande', 'erinnert', 'tagebuch', 'tun']) { this.teil[n] = el('section', n); this.teil[n].hidden = true; }
    const d = el('details', 'netz'), s = el('summary', '', w.linie === 1 || v ? 'Gehirn und Können' : 'Gehirn und Gene'); this.leinwand = el('canvas'); this.leinwand.width = 560; this.leinwand.height = 268; this.leinwand.setAttribute('role', 'img'); this.leinwand.setAttribute('aria-label', 'Gehirn des Wesens als Netz'); this.gene = el('div', 'gene'); this.netztext = el('p');
    this.genNamen = v ? ['Nahrung finden', 'Bauen', 'Forschen', 'Beten', 'Gemeinschaft', 'Kämpfen', 'Eigener Glaube', 'Angst', 'Flieht selbst', 'Maschinenrat'] : [...GEN_NAMEN, 'Weidekost', 'Schmuck', 'Flieht selbst']; for (const n of this.genNamen) this.gene.append(balken(n, 0)); d.append(s, this.netztext, this.leinwand, this.gene); this.details = d; d.ontoggle = () => { this.uhr = 0; };
    const T = this.teil; E.append(kopf, T.jetzt, T.plan, T.text, T.ziel, T.art, T.mag, T.bande, T.meinung, T.erinnert, T.tagebuch, d, T.tun); E.scrollTop = 0;
  }
  // Zeigt w. Wird fünfmal je Sekunde gerufen, Teures höchstens einmal je Sekunde gerechnet
  zeige(sim, haupt, w) {
    const v = w.volk >= 0 ? sim.volk(w.volk) : null, geist = haupt.geist, neu = this.id !== w.id || this.form !== `${!!v}${w.linie}`; if (neu) { this._geruest(w, v); this.form = `${!!v}${w.linie}`; this.uhr = 0; }
    const name = w.char ? voller(w) : w.ich ? rufname(sim, w) : w.name || artName(sim, haupt, w), art = artName(sim, haupt, w), b = taetig(sim, w); if (this.titel.textContent !== name) this.titel.textContent = name;
    const unter = v ? [w.char ? rollenName(w, v) : b || (w.linie === 1 ? art : ''), alterText(w), `von den ${v.name}`].filter(Boolean).join(', ') : [art === name ? '' : art, alterText(w)].filter(Boolean).join(', '); if (this.unter.textContent !== unter) this.unter.textContent = unter;
    // Gerade jetzt
    const h = uhr(sim), B = w.ich ? beschaeftigung(sim, w) : null, was = B ? B.was : 'Unterwegs', satz = B ? B.text : '', denkt = v ? gedanke(sim, w) || '' : '', zustand = `${w.drin ? 'Im Haus. ' : ''}${w.krank ? 'Krank. ' : ''}${w.segen > 0 ? 'Gesegnet. ' : ''}${!v && !w.linie ? `Energie ${prozent(Math.min(1, w.e / (0.9 + w.gene[0] * 1.6 + w.gene[5] * 0.6)))} %. ` : ''}`.trim();
    this._neu('jetzt', [was, satz, denkt, zustand.replace(/\d+/g, (z) => Math.round(z / 5) * 5)].join('|'), () => [el('b', '', was), ...(satz ? [el('p', '', satz)] : []), ...(denkt ? [el('p', 'denkt-er', denkt)] : []), ...(zustand ? [el('p', 'leise', zustand)] : [])]);
    if (this.zeiger) { this.zeiger.style.setProperty('--h', h); const u = `${uhrText(sim).slice(0, 4)}0`; if (this.zeigerText !== u) { this.zeigerText = u; if (!this.gezeigt) this._legende(h); } }
    if (!neu && performance.now() - this.uhr < 1000) return; this.uhr = performance.now();
    if (w.ich) this._wesen(sim, w, v, h); this._charakter(sim, w, v); this._erinnerung(w, v);
    this._neu('tun', `${!!v}${this._stammId(haupt, sim, w)}`, () => { const s = this._stammId(haupt, sim, w); return [knopf('Nur zu diesem Wesen sprechen', () => this.wege.sprich(w.id), 'haupt'), ...(s === undefined ? [] : [knopf('Im Stammbaum zeigen', () => this.wege.stamm(s), 'stamm')])]; }, (box) => this.wege.wille?.(box, w.id));
    if (this.details.open) this._netz(w, v, geist);
  }
  _stammId(haupt, sim, w) { return sim.ort !== null || w.linie === 1 ? undefined : w.art ? haupt.arten.findLast((a) => a.saurier === w.art)?.id : haupt.arten.find((a) => a.id === w.sippe)?.id; }
  _legende(h) { const e = this.gezeigt || stelle(this.lst, h), t = this.gezeigt ? spanne(e) : danach(this.lst, h) || spanne(e); if (this.legende.textContent !== t) this.legende.textContent = t; }
  _wesen(sim, w, v, h) {
    const p = portrait(sim, w), mensch = p.gruppe === 'mensch' || p.gruppe === 'maschine', plan = leiste(tagesplan(sim, w), mensch);
    this._neu('plan', `${tag(sim)}|${plan.map((e) => e.name + e.von).join()}`, () => {
      this.lst = plan; this.gezeigt = null; const L = el('div', 'tagleiste'); L.setAttribute('role', 'group'); L.setAttribute('aria-label', mensch ? 'Tagesplan von 0 bis 24 Uhr' : 'Ein üblicher Tag von 0 bis 24 Uhr');
      for (const e of plan) { const s = knopf('', () => { this.gezeigt = this.gezeigt === e ? null : e; for (const q of L.querySelectorAll('button')) q.setAttribute('aria-pressed', this.gezeigt !== null && q === s); this._legende(uhr(sim)); }); s.style.setProperty('--b', e.bis - e.von); s.style.setProperty('--f', FARBEN[e.farbe]); s.title = spanne(e); s.setAttribute('aria-label', spanne(e)); if (e !== plan[0]) s.tabIndex = -1; L.append(s); }      // ein Halt für die Tabulatortaste, weiter geht es mit den Pfeilen
      const z = el('i'); L.append(z); this.zeiger = z; z.style.setProperty('--h', h); const st = el('div', 'stunden'); for (const q of [0, 6, 12, 18, 24]) st.append(el('span', '', String(q))); this.legende = el('p', 'leise'); this._legende(h); return [el('h4', '', mensch ? 'Heute' : 'Ein üblicher Tag'), L, st, this.legende];
    });
    this._neu('text', p.text, () => [el('p', '', p.text)]); const P = pole(p).slice(0, 6);
    this._neu('art', P.map((q) => q.join()).join('|') + p.staerken + p.schwaechen, () => [el('h4', '', 'Wesen'), ...P.map(([l, r, x]) => { const z = el('div', 'pol'); z.setAttribute('role', 'img'); z.setAttribute('aria-label', `${x >= 50 ? r : l}, ${Math.abs(x - 50) > 30 ? 'sehr' : Math.abs(x - 50) > 14 ? 'deutlich' : 'ein wenig'}`); const u = el('u'); u.style.setProperty('--x', x); const a = el('span', x < 50 ? 'ja' : '', l), c = el('span', x >= 50 ? 'ja' : '', r); z.append(a, u, c); return z; }),
      this._liste([['Stärke', p.staerken.join(', ')], ['Schwäche', p.schwaechen.join(', ')]])]);
    const mag = [['Mag', p.interessen.join(', ')], ['Lieblingsessen', p.speise], ['Lieblingsplatz', p.platz], ['Angst vor', p.angst], ['Abneigung', p.abneigung], ['Eigenheit', p.eigenheit]].filter((q) => q[1]); this._neu('mag', mag.join(), () => [el('h4', '', 'Vorlieben'), this._liste(mag)]);
    const M = meinungen(sim, w, 3); this._neu('meinung', M.map((m) => m.text + Math.round(m.wert * 5)).join('|'), () => (M.length ? [el('h4', '', mensch ? 'Meinungen' : 'Haltung'), ...M.map((m) => { const d = el('div', 'urteil'), k = el('div'), u = el('u'); u.style.setProperty('--x', 50 + m.wert * 50); u.setAttribute('role', 'img'); u.setAttribute('aria-label', m.wert > 0.15 ? 'dafür' : m.wert < -0.15 ? 'dagegen' : 'unentschieden'); k.append(el('b', '', m.titel), u); d.append(k, el('p', '', mensch ? `„${m.text}“` : m.text)); return d; })] : []));
    const st = beziehungsStatus(sim, w), V = v ? vorhabenText(sim, w) : '', bz = v ? beziehungsBlatt(sim, w, 6) : w.liebe > 0 && finde(sim, w.liebe) ? [{ id: w.liebe, name: rufname(sim, finde(sim, w.liebe)), art: 'Gefährte', gut: true }] : [];
    this._neu('bande', [st, V.replace(/\d+ %/, ''), bz.map((q) => `${q.id}${q.art}`).join()].join('|'), () => (st || V || bz.length ? [el('h4', '', 'Beziehungen'), ...(st ? [el('p', '', st)] : []), ...(bz.length ? [this._bande(sim, bz)] : []), ...(V ? [el('p', '', `Gemeinsam: ${V}`)] : [])] : []));
  }
  _liste(l) { const d = el('dl'); for (const [k, x] of l) d.append(el('dt', '', k), el('dd', '', x)); return d; }
  _bande(sim, l) { const d = el('div', 'bez'); for (const q of l) { const k = knopf('', () => { const o = finde(sim, q.id); if (o) this.wege.zu(o); }, q.gut ? 'gut' : 'schlecht'); k.append(el('b', '', q.name), el('span', '', q.art)); d.append(k); } return d; }
  // Berühmte haben zusätzlich ein Ziel und ein Tagebuch
  _charakter(sim, w, v) {
    const c = v && w.char, denkt = !!c && this.wege.denkt(w);
    this._neu('ziel', c ? [c.ziel?.text, prozent(c.ziel?.stand || 0), c.hunger > 0.5, c.erbeVon].join() : '', () => (!c ? [] : [el('h4', '', 'Großes Ziel'), el('p', '', c.ziel ? c.ziel.text : 'Sucht noch ein Ziel.'), ...(c.ziel ? [balken('Fortschritt', c.ziel.stand, 'var(--gold)')] : []), ...(c.hunger > 0.5 ? [el('p', 'krieg', 'Der Hunger bestimmt gerade jede Entscheidung.')] : []), ...(c.erbeVon ? [el('p', 'leise', `Nachfolge von ${c.erbeVon}. Gilt als ${wesenText(c)}.`)] : [])]));
    this._neu('tagebuch', c ? `${c.tagebuch.length}${c.tagebuch.at(-1)?.text}${denkt}` : '', () => (c && c.tagebuch.length ? [el('h4', '', denkt ? 'Tagebuch (denkt gerade nach)' : 'Tagebuch'), ...c.tagebuch.slice(-4).reverse().map((e) => el('p', 'hand', e.text))] : []));
  }
  _erinnerung(w, v) { const l = v && w.erinnerung ? w.erinnerung.slice(0, 3) : [], wunsch = v && w.linie !== 1 && (v.stufe || 0) > 0 && w.koennen ? STAATEN[wunschStaat(w, v)]?.name : ''; this._neu('erinnert', l.map((e) => e.text).join() + wunsch + (v?.staat || ''), () => [...(l.length ? [el('h4', '', 'Erinnert sich'), ...l.map((e) => el('p', 'hand', e.von ? `${e.text} (erzählt von ${e.von})` : e.text))] : []), ...(wunsch ? [el('p', 'leise', wunsch === staat(v).name ? `Ist mit der Staatsform zufrieden: ${wunsch}.` : `Wünscht sich eine andere Staatsform: ${wunsch}.`)] : [])]); }
  _netz(w, v, geist) {
    const masch = w.linie === 1 && geist; this.netztext.textContent = w.linie === 1 ? 'Maschinengeist: ein Gehirn für alle Körper. Es lernt aus jeder Tat auf der Insel.' : v ? `Generation ${w.gen}. Das Kultur-Netz lernt im Leben durch Erfolg, Geschichten und Nachahmung.` : `Generation ${w.gen}. Das Instinkt-Netz lernt ${w.gene[0] < 0.23 ? 'nur durch Auslese' : 'durch Auslese, Spielen und Abschauen'}.`;
    const werte = v ? [...w.koennen, w.glaube, w.angst, 1 - w.refl, w.bund ?? 0] : [...w.gene.slice(0, 8), w.gene[9], w.gene[10], 1 - w.refl], l = this.gene.children; for (let i = 0; i < l.length; i++) { l[i].hidden = i === 9 && v && !geist || w.linie === 1 && i > 5; l[i].lastChild.style.setProperty('--w', prozent(Math.max(0, Math.min(1, werte[i])))); }
    const [a, b, c] = masch ? [M_EIN, M_VERD, M_AUS] : v ? [K_EIN, K_VERDECKT, K_AUS] : [EIN, VERDECKT, AUS]; malNetz(this.leinwand, masch ? geist.w : v ? w.kultur : w.hirn, [a, b, c], v ? TATEN_KURZ : ['Drehen', 'Schub', 'Angriff', 'Gedächtnis', 'Gedächtnis', 'Gedächtnis', 'Gedächtnis', ''], v ? w.p : null, masch ? 5 : 1);
  }
}
function malNetz(c, w, [e, h, a], namen, p, mal = 1) {
  if (!w) return; const k = c.getContext('2d'), B = c.width, H = c.height; k.clearRect(0, 0, B, H);
  const y = (i, n) => 14 + (i + 0.5) * (H - 28) / n, x1 = 12, x2 = 190, x3 = 372;
  const linie = (xa, ya, xb, yb, g) => { const s = Math.min(1, Math.abs(g) * mal / 2.2); if (s < 0.12) return; k.strokeStyle = g > 0 ? `rgba(143,208,180,${s * 0.75})` : `rgba(240,138,93,${s * 0.75})`; k.lineWidth = 0.6 + s * 2.4; k.beginPath(); k.moveTo(xa, ya); k.lineTo(xb, yb); k.stroke(); };
  let i = 0;
  for (let v = 0; v < h; v++) { i++; for (let q = 0; q < e; q++) linie(x1, y(q, e), x2, y(v, h), w[i++]); }
  for (let o = 0; o < a; o++) { if (!namen[o]) break; i++; for (let v = 0; v < h; v++) linie(x2, y(v, h), x3, y(o, a), w[i++]); }
  const punkt = (x, yy, r) => { k.beginPath(); k.arc(x, yy, r, 0, 7); k.fill(); };
  k.fillStyle = '#f4ecdb'; for (let q = 0; q < e; q++) punkt(x1, y(q, e), e > 16 ? 3 : 4); for (let v = 0; v < h; v++) punkt(x2, y(v, h), h > 12 ? 4 : 6);
  k.font = "500 25px 'Alegreya Sans'"; k.textBaseline = 'middle';
  for (let o = 0; o < a; o++) { if (!namen[o]) continue; const s = p ? p[o] : 0.35; k.fillStyle = `rgba(238,201,135,${0.35 + s * 0.65})`; punkt(x3, y(o, a), 5 + s * 11); k.fillStyle = '#f4ecdb'; k.fillText(namen[o], x3 + 24, y(o, a)); }
}
