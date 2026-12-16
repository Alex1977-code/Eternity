// Auswahl der Ziele für den göttlichen Willen: erst die Tat wählen, dann eine oder zwei Figuren, ein Volk, einen Ort oder eine Tierart antippen.
// Funktioniert mit Maus und Finger. Abbruch: Schaltfläche, Escape, Zurück-Taste oder dieselbe Tat noch einmal.
import { WILLE_TATEN, GEBOTE, TRAEUME, RICHTUNG } from '../sim/willetexte.js';
import { geltende, istFrei, murren, verstorbene, befolgung, tatenFuer, schicksal, todesart, MAX_GEBOTE } from '../sim/wille.js';
import { ARTEN } from '../sim/saurier.js';
import { SYMBOLE } from './symbole.js';

const el = (t, k = '', text) => { const e = document.createElement(t); if (k) e.className = k; if (text !== undefined) e.textContent = text; return e; };
const knopf = (text, fn, k = '') => { const b = el('button', k, text); b.type = 'button'; b.onclick = fn; return b; };
const bild = (id) => `<svg viewBox="0 0 24 24" aria-hidden="true">${SYMBOLE[id]}</svg>`;
const FRAGE = { figur: 'Tippe eine Figur an.', zwei: 'Tippe die erste Figur an.', volk: 'Tippe eine Figur oder ein Haus des Volkes an.', umzug: 'Wer soll umziehen? Tippe eine Figur oder ein Haus des Ortes an.', tier: 'Tippe ein Tier an. Gemeint ist seine ganze Art.' };
const prozent = (x) => Math.round(x * 100);

export class WilleWahl {
  // o: { sim(), wesen, blick, kamera, flaeche, effekte, melde(text), weiter(), handy(), schliesse() }
  constructor(o) {
    this.o = o; this.lauf = null; this.art = ''; this.uhr = 0; const k = this.el = el('section'); k.id = 'wille'; k.hidden = true; k.setAttribute('aria-label', 'Göttlicher Wille'); k.setAttribute('aria-live', 'polite'); document.querySelector('#spiel').append(k);
    o.effekte.orte = o.wesen.orte; this.lage = el('p', 'lenkung'); document.querySelector('#maechte .kacheln.wille')?.before(this.lage);
  }
  // ---------- Beginn und Ende ----------
  macht(id, vor = null) {
    const alt = this.lauf?.id === id || this.art === id, T = WILLE_TATEN[id], sim = this.o.sim(); this.aus(); if (alt && !vor) return;
    if (T.wen === 'alle') return this.tue(id, {}); if (T.wen === 'gebot') return sim.voelker.length ? this.gebote() : this.tue(id, {}); if (T.wen === 'tot') return verstorbene(sim).length ? this.tote() : this.tue(id, {});
    if (!(T.wen === 'tier' ? sim.wesen.some((w) => w.volk < 0) : sim.voelker.length)) return this.tue(id, {});      // Die Simulation sagt freundlich, warum es nicht geht
    this.lauf = { id, wen: T.wen, ziel: vor ? { ...vor } : {}, name: null }; this.knopfAn(id, true); document.body.classList.add('zielen');
    if (vor?.wesen) { const w = this.figur(vor.wesen); if (!w) return this.aus(); if (this.weiter(w)) return; } else this.naeher(T.wen);
    this.zeigeFrage(); this.o.flaeche.focus({ preventScroll: true });      // mit der Tastatur: Fadenkreuz in der Bildmitte
  }
  aus() {
    if (this.lauf) { this.knopfAn(this.lauf.id, false); document.body.classList.remove('zielen'); } if (this.art && WILLE_TATEN[this.art]) this.knopfAn(this.art, false);
    this.lauf = null; this.art = ''; this.el.hidden = true; this.el.className = ''; this.el.replaceChildren(); document.body.classList.remove('waehlt'); this.merke([]);
  }
  knopfAn(id, an) { const b = document.querySelector(`#maechte [data-e=${id}]`); if (b) { if (an) b.setAttribute('aria-pressed', 'true'); else b.removeAttribute('aria-pressed'); } }
  merke(ids) { const w = this.o.effekte.gewalten.wille; if (w) w.marken = ids; }
  figur(id) { return this.o.sim().wesen.find((w) => w.id === id && !w.tot) || null; }
  // Aus der Ferne trifft man niemanden: näher heran, dorthin, wo jemand ist
  naeher(wen) {
    const { blick } = this.o, sim = this.o.sim(), o = blick.ort; if (!o.fern && blick.dist < (wen === 'umzug' ? 100 : 72) && Math.hypot(o.x, o.z) < 90) return; const fern = o.fern;
    const v = sim.voelker.slice().sort((a, b) => (fern ? b.pop - a.pop : Math.hypot(a.x - o.x, a.z - o.z) - Math.hypot(b.x - o.x, b.z - o.z)))[0], x0 = v?.x ?? 4, z0 = v?.z ?? 12; let p = v;
    if (wen === 'tier') p = sim.wesen.filter((w) => w.volk < 0).reduce((a, b) => (!a || Math.hypot(b.x - x0, b.z - z0) < Math.hypot(a.x - x0, a.z - z0) ? b : a), null); if (p) blick.zu(p.x, p.z, wen === 'umzug' ? 80 : 44, 1.7, { neigung: 0.6 });
  }
  // ---------- Hinweiszeile und Listen ----------
  zeige(kopf, hinweis, inhalt = [], liste = false) {
    const h = el('header'); h.append(el('b', '', kopf)); if (hinweis) h.append(el('span', '', hinweis)); h.append(knopf(liste ? 'Schließen' : 'Abbrechen', () => this.aus(), 'zu')); this.el.className = liste ? 'liste' : ''; this.el.replaceChildren(h, ...inhalt); this.el.hidden = false; document.body.classList.add('waehlt');
  }
  zeigeFrage() {
    const l = this.lauf, T = WILLE_TATEN[l.id]; this.merke([l.ziel.wesen].filter(Boolean));
    this.zeige(T.name, l.stufe === 'wohin' ? `${l.name} zieht um. Zeig auf die neue Heimat.` : l.ziel.wesen && l.wen === 'zwei' ? `${l.name} und wer noch? Tippe die zweite Figur an.` : FRAGE[l.wen]);
  }
  wahl(kopf, hinweis, eintraege) { const g = el('div', 'auswahl'); g.append(...eintraege); this.zeige(kopf, hinweis, [g], true); document.body.classList.remove('zielen'); }
  eintrag(titel, unter, fn, an = null) { const b = knopf('', fn); b.append(el('b', '', titel)); if (unter) b.append(el('small', '', unter)); if (an !== null) b.setAttribute('aria-pressed', an); return b; }

  gebote() {
    this.art = 'gebot'; this.knopfAn('gebot', true); const sim = this.o.sim(), da = geltende(sim), n = da.length;
    this.wahl('Gebote', istFrei(sim) ? 'Freier Wille ist an: Die Tafel bleibt stehen, aber sie gilt gerade nicht.' : n ? `${n} von ${MAX_GEBOTE} stehen auf der Tafel. Noch einmal antippen streicht ein Gebot.` : `Wähle bis zu ${MAX_GEBOTE}. Sie gelten, bis du sie streichst.`, Object.entries(GEBOTE).map(([k, G]) => {
      const an = da.some((q) => q.art === k); let unter = G.hilfe; if (an) { const [a, b, c, d] = befolgung(sim, k); unter = `${a} folgen, ${b} legen es aus, ${c} brechen es heimlich${d ? `, ${d} kümmert es nicht` : ''}.`; }
      const b = this.eintrag(G.satz, unter, () => { this.ausloesen('gebot', { gebot: k, weg: an }); this.gebote(); }, an); b.dataset.gebot = k; return b;
    }));
  }
  tote() {
    const sim = this.o.sim(); this.art = 'auferwecken'; this.knopfAn('auferwecken', true);
    this.wahl('Auferwecken', 'Wer soll zurückkehren?', verstorbene(sim).map((t) => { const v = sim.volk(t.volk); return this.eintrag(t.name + (t.char?.beiname ? ` ${t.char.beiname}` : ''), `${v ? `Von den ${v.name}. ` : ''}${todesart(t).replace(/^./, (c) => c.toUpperCase())}.`, () => { this.aus(); this.tue('auferwecken', { toter: t.id }); }); }));
  }
  traeume(w) { this.art = 'traum'; this.knopfAn('traum', true); this.wahl('Traum senden', `Was soll ${w.name} träumen?`, Object.entries(TRAEUME).map(([k, t]) => this.eintrag(t.name, `„${t.bild}“`, () => { this.aus(); this.tue('traum', { wesen: w.id, thema: k }); }))); }
  richtungen(w) {
    const sim = this.o.sim(), n = w.art ? ARTEN[w.art].name : sim.haupt.arten.find((a) => a.id === w.sippe)?.name || 'Diese Art'; this.art = 'arterwaehlen'; this.knopfAn('arterwaehlen', true); this.merke(sim.wesen.filter((o) => !o.tot && o.volk < 0 && (w.art ? o.art === w.art : !o.art && o.sippe === w.sippe)).slice(0, 12).map((o) => o.id));
    this.wahl(`Art erwählen: ${n}`, 'Wohin soll die Evolution sie tragen?', Object.entries(RICHTUNG).map(([k, r]) => this.eintrag(r.name, r.satz, () => { this.aus(); this.tue('arterwaehlen', { wesen: w.id, richtung: k }); })));
  }
  // Aus dem Steckbrief: alles, was zu dieser Figur passt
  fuer(id) {
    const w = this.figur(id); if (!w) return; this.aus(); const l = tatenFuer(w); if (!l.length) return this.o.melde('An Maschinenkörpern prallt dein Wille freundlich ab.'); if (l.length === 1) { this.o.schliesse(); return this.macht(l[0], { wesen: id }); }
    this.art = 'fuer'; this.merke([id]); this.wahl(`Dein Wille für ${w.name}`, '', l.map((k) => { const T = WILLE_TATEN[k], b = this.eintrag(T.name, T.hilfe, () => { this.aus(); if (T.wen === 'zwei' || T.wen === 'umzug') this.o.schliesse(); this.macht(k, { wesen: id }); }); b.insertAdjacentHTML('afterbegin', bild(k)); b.classList.add('mitbild'); return b; }));
  }
  // ---------- Antippen ----------
  treffe(e, passt) {
    const { wesen, kamera, flaeche } = this.o, B = flaeche.clientWidth, H = flaeche.clientHeight, p = kamera.position.clone(), sim = this.o.sim(); let best = null, bd = e.pointerType === 'touch' ? 52 : 34;
    for (const w of sim.wesen) { const o = wesen.orte.get(w.id); if (!o || w.tot || !passt(w)) continue; p.set(o.x, o.y + 0.35, o.z).project(kamera); if (p.z > 1) continue; const d = Math.hypot((p.x + 1) / 2 * B - e.clientX, (1 - p.y) / 2 * H - e.clientY); if (d < bd) { bd = d; best = w; } } return best;
  }
  klick(e) {
    if (!this.lauf) { if (!this.el.hidden && this.o.handy()) { this.aus(); return true; } return false; }
    const l = this.lauf, sim = this.o.sim(), p = this.o.blick.treffer(e.clientX, e.clientY);
    if (l.stufe === 'wohin') { if (!p || Math.hypot(p.x, p.z) > 95) return this.stups('Zeig auf eine Stelle an Land.'); const z = { ...l.ziel, zu: [p.x, p.z] }, id = l.id; this.aus(); this.tue(id, z); return true; }
    const w = this.treffe(e, l.wen === 'tier' ? (o) => o.volk < 0 : (o) => o.volk >= 0 && o.id !== l.ziel.wesen);
    if (w) { if (this.weiter(w)) return true; this.zeigeFrage(); return true; }
    if ((l.wen === 'volk' || l.wen === 'umzug') && p) { let b = null, bd = 13; for (const v of sim.voelker) for (const h of v.haeuser) { const d = Math.hypot(h.x - p.x, h.z - p.z); if (d < bd) { bd = d; b = [v, h]; } } if (b) { const [v, h] = b, z = { volk: v.id }; if (l.wen === 'volk') { const id = l.id; this.aus(); this.tue(id, z); return true; } l.ziel = { ...z, x: h.x, z: h.z }; l.name = v.orte?.find((o) => o.id === h.ort)?.name || `Ein Ort der ${v.name}`; l.stufe = 'wohin'; this.zeigeFrage(); return true; } }
    return this.stups(l.wen === 'tier' ? 'Da ist kein Tier. Tippe genau auf eines.' : l.wen === 'volk' || l.wen === 'umzug' ? 'Da wohnt niemand. Tippe auf ein Haus oder eine Figur.' : 'Da steht niemand. Tippe genau auf eine Figur.');
  }
  // Auf das Namensschild getippt: Gemeint ist die Figur darunter. false: Es wird gerade niemand gesucht
  nimm(w) {
    const l = this.lauf; if (!l) return false; if (l.stufe === 'wohin') { const z = { ...l.ziel, zu: [w.x, w.z] }, id = l.id; this.aus(); this.tue(id, z); return true; }
    if (l.wen === 'tier' ? w.volk >= 0 : w.volk < 0 || w.id === l.ziel.wesen) return this.stups(l.wen === 'tier' ? 'Das ist ein Mensch. Tippe auf ein Tier.' : 'Das ist dieselbe Figur. Tippe eine andere an.'); if (!this.weiter(w)) this.zeigeFrage(); return true;
  }
  stups(text) { const s = this.el.querySelector('header span'); if (s) { s.textContent = text; this.el.classList.remove('stups'); void this.el.offsetWidth; this.el.classList.add('stups'); } return true; }
  // Eine Figur steht fest. true: Die Tat ist ausgelöst oder fragt in einer Liste weiter
  weiter(w) {
    const l = this.lauf, sim = this.o.sim(), id = l.id;
    if (l.wen === 'tier') { this.aus(); this.richtungen(w); return true; } if (id === 'traum') { this.aus(); this.traeume(w); return true; }
    if (l.wen === 'zwei') { if (l.ziel.wesen && l.ziel.wesen !== w.id) { const z = { wesen: l.ziel.wesen, zweites: w.id }; this.aus(); this.tue(id, z); return true; } l.ziel.wesen = w.id; l.name = w.name; return false; }
    if (l.wen === 'umzug') { l.ziel = { wesen: w.id, volk: w.volk }; l.name = sim.volk(w.volk)?.orte?.find((o) => o.id === w.heim)?.name || w.name; l.stufe = 'wohin'; return false; }
    this.aus(); this.tue(id, l.wen === 'volk' ? { volk: w.volk } : { wesen: w.id }); return true;
  }
  ausloesen(id, ziel) { const sim = this.o.sim(), e = sim.ereignis(id, ziel.x || 0, ziel.z || 0, null, ziel); this.o.weiter(); if (!e) this.o.melde(sim.goettlich.letzte?.text || 'Das geht gerade nicht.'); this.frisch(true); return e; }
  tue(id, ziel) { const e = this.ausloesen(id, ziel); if (e) { this.o.effekte.gewalten.wille?.blickfang(id, this.o.blick, e); if (this.o.handy()) this.o.melde(this.o.sim().goettlich.letzte.text); } return e; }      // Auf dem Handy liegt die Chronik verdeckt
  // ---------- Nebenbei ----------
  // Steckbrief: eine Schaltfläche und, falls es etwas gibt, das Schicksal dieser Figur
  knopf(box, id) { const b = knopf('Wille', () => this.fuer(id), 'stamm wille'); b.title = 'Was du mit dieser Figur vorhaben könntest'; const s = el('p', 'schicksal'), st = box.querySelector('.stamm'); if (st) st.after(b, s); else box.append(b, s); this.brief = { s, id }; }
  frisch(sofort = false) {
    if (!sofort && (this.uhr = (this.uhr + 1) % 4)) return; const sim = this.o.sim(), m = murren(sim), frei = istFrei(sim);
    this.lage.textContent = frei ? 'Freier Wille: Sie entscheiden selbst und blühen auf.' : m > 0.6 ? 'Es wird laut gemurrt. Viele hören kaum noch hin.' : m > 0.2 ? 'Manche murren schon über so viel Lenkung.' : 'Sie nehmen deine Führung gelassen.'; this.lage.classList.toggle('murren', !frei && m > 0.2);
    const f = document.querySelector('#maechte [data-e=freierwille]'); if (f) f.setAttribute('aria-pressed', frei);
    const b = this.brief; if (b?.s.isConnected) { const w = this.figur(b.id), q = w && schicksal(sim, w), t = !q ? '' : [q.tier && 'Ist gerade ein Schaf.', q.auserwaehlt && 'Erwählt: Nichts kann dieser Figur etwas anhaben.', q.prophet && 'Verkündet dein Wort.', q.mutig && 'Hat keine Angst.', q.traum && 'Folgt einem Traum.', q.idee && 'Sprüht vor Ideen.', q.zurueck && 'War schon einmal tot.'].filter(Boolean).join(' '); if (b.s.textContent !== t) b.s.textContent = t; }
    if (this.art === 'gebot' && !sofort) for (const q of geltende(sim)) { const s = this.el.querySelector(`[data-gebot=${q.art}] small`); if (s) { const [a, c, d, n] = befolgung(sim, q.art); s.textContent = `${a} folgen, ${c} legen es aus, ${d} brechen es heimlich${n ? `, ${n} kümmert es nicht` : ''}.`; } }
  }
}
export { prozent };
