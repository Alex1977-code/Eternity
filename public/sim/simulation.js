import { Zufall, klemme, weich } from './zufall.js';
import { menschen as menschenText } from './grammatik.js';
import { Welt, HALB } from './welt.js';
import { neuesWesen, leeresWesen, lebe, G, GENE, formVon } from './leben.js';
import { lebeMensch, lebeVolk, werdeMensch, kann, STUFE_AB, neuesVolk, trittBei, TECHNIK } from './volk.js';
import { bette } from './gehirn.js';
import { vererbe } from './siedlung.js';
import { EREIGNISSE, loeseAus, wirke, wellenfront, beende } from './ereignisse.js';
import { erlebe, trauere, merke } from './seele.js';
import { reagiere, urteile, deuteTat } from './reaktion.js';
import { gruendeOrt, ortzeit, LANDSCHAFT } from './ort.js';
import { befiehlStaat } from './politik.js';
import { nachruf, hoereGott } from './charakter.js';
import { saurierTakt, saurierzeit, zaehleArten, ARTEN } from './saurier.js';
import { NATUR, bedrohung } from './gewalten.js';
import { nimmAn, verschmaehe, verlangeOpfer } from './opfer.js';
import { REGIONEN as LAENDER, neueWelt, weltzeit, welt as weltbevoelkerung, ausAltemStand, weltEreignis, weltweit, ohneNamensvetter, reichBei } from './weltreiche.js';
import { deute, antworte, gebetText, WILLE } from './sprache.js';
import { artenTakt, neueArt } from './arten.js';
import { neuerGeist, pruefeGeist } from './nachher.js';
import { geburt, erfahre, packe as packeIch, entpacke as entpackeIch } from './persoenlichkeit.js';
import { uhr, tag, stelleUhr, UHR_AB, LEBENSTEMPO } from './tagesablauf.js';
import { herden } from './vieh.js';
import { beziehungsTakt, verabschiede, packe as packeBez, entpacke as entpackeBez, nachLaden, uebernimmChar, stelleTempo } from './beziehungen.js';
import { wahrnehmungsTakt, ereignisNahe, merkNr, abschied } from './wahrnehmung.js';
import { bewahre } from './wille.js';
import { zufallsTakt } from './zufaelle.js';   // T11 Zufälle

export const ZEITALTER = ['Einzeller', 'Vielzeller', 'Fische', 'Landgang', 'Säugetiere', 'Urmenschen', 'Stämme', 'Dörfer', 'Antike', 'Mittelalter', 'Industrie', 'Moderne', 'Raumfahrt', 'Hochzivilisation', 'Erwachen', 'Zwei Menschheiten'];
// Erdzeitraffer: Jahre je Takt. Am Anfang Jahrmilliarden, am Ende Jahre.
const JAHRE = [900000, 260000, 90000, 60000, 30000, 900, 60, 6, 2, 0.9, 0.2, 0.08, 0.06, 0.05, 0.05, 0.05];
const NEU = [
  '', 'Zellen bleiben nach der Teilung zusammen: die ersten Vielzeller.', 'Die ersten Fische ziehen durch die Bucht.', 'Das Leben kriecht an Land.',
  'Warmes Blut, schnelle Beine: Säugetiere bevölkern die Insel.', 'Etwas richtet sich auf und sieht zum Himmel.', 'Aus Horden werden Stämme.',
];
stelleTempo(LEBENSTEMPO);      // Fristen in Liebe und Streit zählen im Maß eines Lebens
const ZELL = 8, GN = Math.ceil((HALB * 2) / ZELL);
const MAX_WILD = 300;
const KEINE_GEFAHR = { staerke: 0, x: 0, z: 0 };   // wird wiederverwendet, damit pro Takt kein Speicher anfällt
const FELDER = ['takt', 'jahr', 'sauerstoff', 'zeitalter', 'hoechstes', 'naechsteId', 'naechstesVolk', 'effekte', 'stimme', 'gottNah', 'friedenswille', 'gebete', 'chronik', 'ausbreitung', 'vollendet', 'zaehler', 'dueng', 'erwaermung', 'jahrNull', 'ursuppeBis', 'erde', 'voelker', 'dino', 'dinoAb', 'arten', 'naechsteArt', 'menschenArt', 'menschAb', 'netzAusBis', 'zweiAb', 'artMeldung'];
FELDER.push('zufaelle', 'fahrten', 'zuf');   // T11 Zufälle
FELDER.push('phaen');      // Schneedecke, warme Quellen, Komet (phaenomene.js)
FELDER.push('vorhaben', 'naechstesVorhaben', 'gespraeche', 'bezAb', 'reize', 'reizNr', 'antworten', 'umweltStand');      // beziehungen.js, wahrnehmung.js
FELDER.push('schonBis', 'uhrAb');      // Versatz der Uhr in Takten: ferne Länder haben ihre eigene Ortszeit (tagesablauf.js)
FELDER.push('nachlass');      // Ruinen von Völkern, nach denen niemand mehr kam
FELDER.push('goettlich');      // Gebote, Propheten, Gärten, Verstorbene (wille.js)
export function darfMensch(sim, sippe) { if (!sim.voelker.length || !sim.natur) { if (sim.menschenArt.length) { sim.menschenArt = []; sim.menschAb = undefined; } return true; } return sim.menschenArt.includes(sippe) || sim.menschenArt.length < 3 && sim.takt < sim.menschAb + 1200; }

// Gewichte als Int16 (mal 1000) in base64: kleiner, schneller und genauer als Zahlentext
const i16 = new Int16Array(4096), u8 = new Uint8Array(i16.buffer);
const pack = (w) => { for (let i = 0; i < w.length; i++) i16[i] = Math.max(-32767, Math.min(32767, Math.round(w[i] * 1000))); return btoa(String.fromCharCode.apply(null, u8.subarray(0, w.length * 2))); };
const auspack = (t) => { if (typeof t !== 'string') return Float32Array.from(t); const b = atob(t), w = new Float32Array(b.length / 2); for (let i = 0; i < b.length; i++) u8[i] = b.charCodeAt(i); for (let i = 0; i < w.length; i++) w[i] = i16[i] / 1000; return w; };
// Alte Stände haben weniger Gene: Was fehlt, kommt vom Bauplan
const ergaenze = (g, art) => { const a = new Float32Array(GENE); a.set([0, 0, 0, 0, 0, 0, 0, 0, 0, 0.5, 0.08, 0.02, 0.02, 0.02]); if (art && ARTEN[art]) for (const [i, x] of ARTEN[art].ziel) a[i] = x; a.set(g); return a; };

// Ein Takt im Leben eines einzelnen Wesens. Als eigene Funktion, weil V8 sonst den ganzen Takt verwirft, sobald ein Wesen andere Felder hat als die übrigen
function lebeEins(sim, w) {
  w.px = w.x; w.pz = w.z;
  if (w.tot) return;
  // In den Ländern ist die Menschheit schon da, neue Arten entstehen nur auf der Insel: Ein Tier, das sich dort aufrichten will, bleibt ein Tier
  if (w.volk < 0 && w.form >= 5 && sim.ort !== null && w.zahm === undefined) { w.gene[G.HIRN] = 0.48; w.form = formVon(w.gene); }
  if (w.volk < 0 && w.form >= 5 && sim.hoechstes >= 4 && sim.ort === null && (sim.voelker.length || sim.formen[5] + sim.formen[6] >= 5) && darfMensch(sim, w.sippe)) { if (!sim.menschenArt.includes(w.sippe)) { sim.menschenArt.push(w.sippe); if (sim.ort === null && sim.menschenArt.length > 1 && sim.voelker.length) sim.schreibe(['Eine zweite Menschenart richtet sich auf. Beide Seiten starren. Keine gibt zu, dass sie erschrocken ist.', 'Noch eine Menschenart! Drei Cousins teilen sich jetzt eine Insel.'][sim.menschenArt.length - 2], 'zeit'); } sim.menschAb ??= sim.takt; werdeMensch(sim, w); sim.natur++; }
  if (w.volk >= 0) lebeMensch(sim, w);
  else lebe(sim, w);
}
// Wer gestorben ist, verlässt die Liste, die Reihenfolge bleibt
function ohneTote(l) { let n = 0; for (let i = 0; i < l.length; i++) { const w = l[i]; if (!w.tot) { if (n !== i) l[n] = w; n++; } } l.length = n; }

export class Simulation {
  // ort: null = die Insel, sonst die Nummer eines Landes. haupt: die Insel-Simulation, zu der das Land gehört
  constructor(saat = 1, ort = null, haupt = null, leer = false) {
    this.saat = saat; this.ort = ort; this.haupt = haupt || this;
    this.z = new Zufall(saat);
    this.welt = new Welt(saat % 100000, ort === null ? null : LANDSCHAFT[ort]);
    this.wesen = []; this.voelker = []; this.geboren = [];
    this.takt = 0; this.jahr = 0; this.sauerstoff = 0.1; this.zeitalter = 0; this.hoechstes = 0;
    this.naechsteId = 1; this.naechstesVolk = 0; this.gebaeudeVersion = 0;
    this.effekte = []; this.stimme = null; this.wille = new Float32Array(GENE); this.gottNah = 0; this.friedenswille = 0;
    this.gebete = []; this.chronik = []; this.signale = []; this.ausbreitung = 0; this.vollendet = null; this.leer = 0; this.dueng = 0; this.erwaermung = 0; this.jahrNull = null; this.ursuppeBis = 4000; this.dino = null; this.raeuber = []; this.bestand = {}; this.zuege = {}; this.fern = {}; this.frei = []; this.auge = null; this.erde = haupt ? haupt.erde : neueWelt();
    this.zaehler = { geburten: 0, tode: 0, segen: 0, zorn: 0, worte: 0, erhoert: 0, ursachen: {} };
    this.maxMenschen = 600; this.uhrAb = UHR_AB; this.menschen = 0; this.natur = 0; this.platzWild = 1; this.vieh = 0; this.formen = [0, 0, 0, 0, 0, 0, 0]; this.formenFrei = [0, 0, 0, 0, 0, 0, 0]; this.vorteil = [1, 1, 1, 1, 1, 1, 1]; this.scheu = false;
    this.arten = []; this.naechsteArt = 1; this.menschenArt = []; this.geist = null; this.netzAusBis = 0; this.zweiAb = 0;
    this.vorhaben = []; this.naechstesVorhaben = 0; this.gespraeche = []; this.bezAb = 0; this.reize = []; this.reizNr = 0; this.antworten = []; this.umweltStand = 0;
    this.zufaelle = []; this.fahrten = []; this.zuf = null;   // T11 Zufälle
    this.raster = null; this.sterbefall = true;      // true: Im nächsten Takt sind Tote auszusortieren (nicht gespeichert, nach dem Laden einmal nachsehen)
    wirke(this);
    if (ort === null) { for (let i = 0; i < 70; i++) this.saeZelle(12, 56, 16); const a = neueArt(this, this.wesen[0].gene, 0, null, 70); for (const w of this.wesen) w.sippe = a.id; this.schreibe('In der Bucht regt sich etwas. Das erste Leben.', 'zeit'); }
    else { this.ursuppeBis = -1; this.maxMenschen = 240; if (!leer) { gruendeOrt(this); ohneNamensvetter(this); } }
    zaehleArten(this); this.ordne();
  }

  // ---------- Hilfen ----------
  get uhr() { return uhr(this); }      // Tageszeit, 0 bis 24
  get tag() { return tag(this); }
  // Die Uhr eines fernen Landes nach der Insel stellen. Länder laufen im Hintergrund mit eigener Taktzahl, deshalb bei jeder Ankunft neu.
  stelleOrtszeit() { if (this.ort !== null) stelleUhr(this, this.haupt, (LAENDER[this.ort].laenge * 180) / Math.PI + 42); }
  get ortsname() { return this.ort === null ? 'Insel' : LAENDER[this.ort].name; }
  get enge() { return this.ort === null ? this.erde.enge : (this.erde.regionen[this.ort]?.druck || 0.5) * 1.02; }
  get zeitalterName() { return this.zeitalter === 3 && saurierzeit(this) ? 'Dinosaurier' : ZEITALTER[this.zeitalter]; }
  schreibe(text, art = '', titel = '') {
    this.chronik.push({ takt: this.takt, jahr: this.jahr, text, art, titel });
    if (this.chronik.length > 160) this.chronik.splice(0, this.chronik.length - 160);
  }
  signal(typ, x, z, mehr) {
    this.signale.push({ typ, x, z, ...mehr });
    if (this.signale.length > 120) this.signale.shift();
  }
  // Etwas geschieht: Wer in der Nähe ist, bemerkt es und antwortet nach seiner Art. o: { art, stark 0..1, wer, gut, opfer } (wahrnehmung.js)
  ereignisNahe(x, z, r, o) { return ereignisNahe(this, x, z, r, o); }
  volk(id) {
    for (const v of this.voelker) if (v.id === id) return v;
    return null;
  }
  saeZelle(x, z, streu = 10) {
    for (let i = 0; i < 80; i++) {
      const a = this.z.bereich(0, 6.283), d = streu * Math.sqrt(this.z.zahl()) + i * 0.8;
      const nx = x + Math.cos(a) * d, nz = z + Math.sin(a) * d, h = this.welt.h(nx, nz);
      if (h < -0.4 && h > -6) { const w = neuesWesen(this, nx, nz); w.sippe = this.arten.findLast((a) => !a.bis && a.form < 2)?.id ?? (this.arten.length ? neueArt(this, w.gene, 0, null).id : 0); this.wesen.push(w); return; }
    }
  }
  stirb(w, grund) {
    if (w.tot || (this.schutz && w.volk >= 0 && NATUR.has(grund)) || (grund === 'tsunami' && w.art && ARTEN[w.art].fliegt)) return;      // Wer fliegt, sieht der Welle von oben zu
    if (w.volk >= 0 && bewahre(this, w, grund)) return;      // Auserwählte und Gäste im Garten
    w.tot = this.sterbefall = true; if (w.zug) this.zuege[w.zug]--; else if (w.art) this.bestand[w.art]--;
    this.zaehler.tode++;
    this.zaehler.ursachen[grund] = (this.zaehler.ursachen[grund] || 0) + 1;
    if (w.volk >= 0) {
      const v = this.volk(w.volk);
      if (v) v.stimmung = klemme(v.stimmung - (grund === 'alter' ? 0.001 : 0.006));
      if (w.char) nachruf(this, w, grund);
      if (grund === 'alter') abschied(this, w); else this.ereignisNahe(w.x, w.z, 7, { art: 'tod', stark: 0.4, wer: w.id, gut: -1 }); verabschiede(this, w); trauere(this, w);
    } else if (w.liebe) verabschiede(this, w);
    if (grund !== 'alter' && grund !== 'hunger' && grund !== 'verdraengt') this.signal('tod', w.x, w.z, { grund });
    this.welt.nahrung[this.welt.zelle(w.x, w.z)] += 0.12;
  }
  // Nachbarschaft: alle Wesen nach Gitterzellen sortiert, das Nötigste dicht in Zahlenfeldern. So braucht der Blick in die Runde (lebe) kaum Speicherzugriffe.
  ordne() {
    const l = this.wesen, n = l.length; let R = this.raster;
    if (!R || R.x.length < n) { const m = n * 2 + 64; R = this.raster = { von: new Int32Array(GN * GN + 1), c: new Int32Array(m), x: new Float64Array(m), z: new Float64Array(m), kraft: new Float32Array(m), jagd: new Float32Array(m), sippe: new Int32Array(m), form: new Int8Array(m), w: [] }; }
    const { von, c } = R; von.fill(0); R.w.length = n;
    for (let i = 0; i < n; i++) { const w = l[i], k = klemme(((w.z + HALB) / ZELL) | 0, 0, GN - 1) * GN + klemme(((w.x + HALB) / ZELL) | 0, 0, GN - 1); c[i] = k; von[k + 1]++; }
    for (let k = 0; k < GN * GN; k++) von[k + 1] += von[k];
    for (let i = n - 1; i >= 0; i--) {
      const w = l[i], g = w.gene, frei = !w.art && w.zahm === undefined, q = --von[c[i] + 1];      // von rückwärts gefüllt bleibt die Reihenfolge in der Zelle
      R.w[q] = w; R.x[q] = w.x; R.z[q] = w.z; if (w.volk >= 0) { R.jagd[q] = -1; R.sippe[q] = -1e9; R.form[q] = -1; continue; }
      R.kraft[q] = g[G.GROESSE] + g[G.MUSKEL] * 0.7; R.jagd[q] = frei && !w.zug && !(this.scheu && w.form === 4) ? g[G.JAGD] : -1; R.sippe[q] = frei ? w.sippe : -1e9; R.form[q] = g[G.SOZIAL] > 0.25 ? w.form : -1;
    }
    for (let k = 0; k < GN * GN; k++) von[k] = von[k + 1]; von[GN * GN] = n;
  }
  nachbarn(x, z, fn, r = 8) {
    const i = klemme(((x + HALB) / ZELL) | 0, 0, GN - 1), j = klemme(((z + HALB) / ZELL) | 0, 0, GN - 1), m = r + 1;
    const i0 = Math.max(0, i - 1, ((x - m + HALB) / ZELL) | 0), i1 = Math.min(GN - 1, i + 1, ((x + m + HALB) / ZELL) | 0), j0 = Math.max(0, j - 1, ((z - m + HALB) / ZELL) | 0), j1 = Math.min(GN - 1, j + 1, ((z + m + HALB) / ZELL) | 0);
    const { von, w } = this.raster;
    for (let b = j0; b <= j1; b++) for (let k = von[b * GN + i0], e = von[b * GN + i1 + 1]; k < e; k++) fn(w[k]);
  }
  // Wie groß ist die Gefahr hier, und in welche Richtung geht es von ihr weg?
  gefahr(x, z, wer = null) {
    const g = KEINE_GEFAHR; g.staerke = 0;
    // Jäger an Land ängstigen alles, was läuft. Haie ängstigen nur, wer selbst im Wasser lebt, und nie einen Menschen.
    const A = wer && wer.art ? ARTEN[wer.art] : null;
    if (!A || !A.jagt && !A.fliegt) { const nass = wer && wer.volk < 0 && this.raeuber.length ? (A ? !!A.wasser : this.welt.h(x, z) < this.welt.meer - 0.3) : false; for (const q of this.raeuber) { if (q.nass !== nass) continue; const dx = x - q.x, dz = z - q.z, d2 = dx * dx + dz * dz; if (d2 >= q.r * q.r) continue; const d = Math.sqrt(d2), s = 1 - d / q.r; if (s > g.staerke) { g.staerke = s; g.x = dx / (d || 1); g.z = dz / (d || 1); } } }
    for (const e of this.effekte) {
      let s = 0, rx = x - e.x, rz = z - e.z;
      if (e.typ === 'vulkan' || e.typ === 'seuche') s = 1 - Math.hypot(rx, rz) / (e.r * 1.45);
      else if (e.typ === 'meteor') { if (e.rest > 110) s = 1.15 - Math.hypot(rx, rz) / 55; }
      else if (e.typ === 'tsunami') {
        const d = x * e.dx + z * e.dz - wellenfront(1 - e.rest / e.dauer).s, h = this.welt.h(x, z);
        if (d > -2 && d < 34 && h < 7.5 && h > -0.5) { s = 1 - d / 34; rx = this.welt.h(x + 2, z) - this.welt.h(x - 2, z) + e.dx * 0.6; rz = this.welt.h(x, z + 2) - this.welt.h(x, z - 2) + e.dz * 0.6; }
      }
      else { const b = bedrohung(e, x, z); if (b) { s = b[0]; rx = x - b[1]; rz = z - b[2]; } }
      if (s > g.staerke) { const l = Math.hypot(rx, rz) || 1; g.staerke = s; g.x = rx / l; g.z = rz / l; }
    }
    return g;
  }
  befehlFuer(w, v) {
    const s = this.stimme;
    if (!s || s.tat < 0) return { tat: -1, kraft: 0 };
    const gemeint = s.volk === null || s.volk === v.id ? 1 : 0.25;
    return { tat: s.tat, kraft: s.kraft * s.vorzeichen * (s.wesen === w.id ? 1.4 : gemeint) };
  }

  // ---------- Ein Takt ----------
  schritt() {
    this.takt++;
    if (this.ort === null) this.jahr += JAHRE[this.zeitalter]; else this.jahr = this.haupt.jahr;
    wirke(this);
    if (this.takt % 4 === 0) this.welt.wachse(this.wuchs, 4);
    if (this.stimme) {
      this.stimme.kraft *= 0.9972;
      if (this.stimme.kraft < 0.06) this.stimme = null;
    }
    this.gottNah *= 0.9975;
    this.friedenswille *= 0.997;
    for (let i = 0; i < GENE; i++) this.wille[i] *= 0.9982;

    if (this.auge) { this.auge.beter = this.auge.n || 0; this.auge.n = 0; }
    wahrnehmungsTakt(this, this.uhr);
    for (const w of this.wesen) lebeEins(this, w);
    if (this.geboren.length) { this.wesen.push(...this.geboren); this.geboren.length = 0; }
    if (this.sterbefall) { this.sterbefall = false; ohneTote(this.wesen); }
    this.ordne(); beziehungsTakt(this);
    zufallsTakt(this);   // T11 Zufälle

    if (this.takt % 10 === 0) { this.zaehle(); saurierTakt(this); if (this.takt % 20 === 0 && this.ort === null) artenTakt(this); pruefeGeist(this); }
    if (this.takt % 100 === 0) { this.erdzeit(); herden(this); }
    if (this.takt % 120 === 0) this.bete();
  }

  zaehle(leben = true) {
    for (const v of this.voelker) v.pop = 0;
    this.menschen = 0; this.natur = 0;      // natur: Menschen ohne Maschinenkörper
    const formen = [0, 0, 0, 0, 0, 0, 0]; let zahm = 0;      // Vieh gehört den Menschen und zählt nicht zum wilden Leben
    for (const w of this.wesen) {
      if (w.zahm !== undefined) { zahm++; continue; } formen[w.form]++;
      if (w.volk >= 0) { this.menschen++; if (w.linie !== 1) this.natur++; const v = this.volk(w.volk); if (v) v.pop++; }
    }
    this.formen = formen;
    // Nachwuchs je Körperform: Seltene Fische holen auf, und nach den Sauriern breiten sich die Pelztiere aus, bis sie mit den Lurchen gleichziehen
    const v = this.vorteil, pelz = this.ort === null && this.dino?.pelz && formen[4] <= Math.min(this.voelker.length ? 50 : 80, formen[3] * 1.2); v[2] = this.ort === null && formen[2] < 30 ? 2 : 1; const neu = pelz && this.hoechstes < 4; v[3] = neu ? 0.5 : pelz ? 0.8 : 1; v[4] = neu ? 2.5 : pelz ? 1.25 : 1; this.scheu = !!pelz && formen[4] < 40;      // solange sie wenige sind, erwischt sie kaum ein Räuber
    const ohne = this.formenFrei = formen.slice(); let fest = 0; for (const w of this.wesen) { if (w.art) ohne[w.form]--; if (w.art || w.zug) fest++; }      // Tiere mit festem Platz haben ihre eigene Obergrenze und nehmen den anderen wenig weg
    this.vieh = zahm; const wild = this.wesen.length - this.menschen - zahm - fest * (saurierzeit(this) ? 0.15 : 0.4);
    this.platzWild = klemme(((this.ort === null ? MAX_WILD : 220) - Math.min(150, this.menschen * 1.6) - wild) / 60);
    if (!leben) return;
    for (const v of this.voelker) if (v.pop) lebeVolk(this, v);
    const leer = this.voelker.filter((v) => !v.pop);
    if (leer.length) { this.voelker = this.voelker.filter((v) => v.pop); this.gebaeudeVersion++; }
    for (const v of leer) {
      const g = vererbe(this, v), n = v.haeuser.length; if (!g) (this.nachlass ||= []).push({ name: v.name, x: v.x, z: v.z, orte: v.orte, haeuser: v.haeuser, wege: v.wege });
      this.schreibe(`Die ${v.name} sind erloschen. ${n > 3 ? `Ihre Häuser stehen leer${g ? `, und in den Ruinen spielen bald die Kinder der ${g.name}` : ''}.` : 'Nur eine kalte Feuerstelle ist geblieben.'}`, 'zorn');
      for (const o of this.voelker) { delete o.krieg[v.id]; delete o.beziehung[v.id]; }
    }
    if (leer.length && !this.voelker.length) this.schreibe(this.ort === null ? 'Der letzte Mensch der Insel ist tot. Die Türen stehen offen, der Wind geht hinein. Im Gebüsch richtet sich etwas auf und schaut.' : 'Der letzte Mensch hier ist tot. Die Häuser gehören jetzt den Tieren.', 'zorn');
    if (this.nachlass?.length && this.voelker.length && this.voelker[0].orte?.length) { for (const v of this.nachlass) vererbe(this, v); this.nachlass = undefined; }

    // In der Ursuppe entsteht Leben auch von selbst
    if (this.wesen.length - fest < 14 && this.takt < this.ursuppeBis) this.saeZelle(12, 56, 16);
    if (!this.wesen.length) {
      if (this.leer++ === 0) this.schreibe('Stille. Alles Leben ist erloschen. Nur du kannst es neu säen.', 'zorn');
    } else this.leer = 0;
    this.zeitalterBestimmen();
  }

  erdzeit() {
    if (this.ort !== null) { if (!this.voelker.length) this.neueSiedler(); ortzeit(this); ohneNamensvetter(this); return; }
    // Algen und Einzeller reichern Sauerstoff an. Das begrenzt, wie komplex Leben werden kann.
    const algen = Math.min(1, this.wesen.length / 160);
    this.sauerstoff = Math.min(1, this.sauerstoff + 0.0125 * (0.25 + algen));
    const gruen = weich(0.28, 0.72, this.sauerstoff);
    if (Math.abs(gruen - this.welt.gruen) > 0.02) this.welt.grenzenNeu(gruen);
    // Industrie und Moderne heizen das Klima auf, die Raumfahrtzeit bekommt es in den Griff
    const vorher = this.erwaermung;
    for (const v of this.voelker) {
      const st = v.stufe || 0, anteil = v.pop / 100;
      if (st === 4 || st === 5) { if (this.erwaermung < 0.65) this.erwaermung += 0.022 * anteil; }
      else if (st >= 6) this.erwaermung = klemme(this.erwaermung - 0.03 * anteil);
    }
    if (vorher < 0.2 && this.erwaermung >= 0.2 && !this.effekte.some((e) => e.typ === 'klimawandel')) this.schreibe('Aus den Schloten steigt Rauch. Das Klima beginnt sich zu erwärmen.', 'zorn');
    weltzeit(this);
  }

  // Ein Land, in dem niemand überlebt hat, bleibt nicht leer: Vom Meer her kommen neue Siedler
  neueSiedler() {
    const h = this.haupt, z = this.z, ahnen = h.wesen.filter((w) => w.volk >= 0 && w.talent && w.linie !== 1 && !w.tot), re = reichBei(h, this.ort); if (!ahnen.length || !re || this.gefahr(8, 12).staerke > 0.1) return;
    const v = neuesVolk(this, 8, 12, re.name, re.farbe); if (!v) return; v.wissen = h.voelker.reduce((m, o) => Math.max(m, o.wissen), 0) * 0.9; while (v.techniken < TECHNIK.length && v.wissen >= TECHNIK[v.techniken][0]) v.techniken++; v.staat = re.staat; v.nahrung = 40;
    for (let i = 0; i < 16; i++) { const a = z.wahl(ahnen), b = z.wahl(ahnen), w = neuesWesen(this, v.x + z.bereich(-4, 4), v.z + z.bereich(-4, 4), a, b); w.gene[G.HIRN] = Math.max(w.gene[G.HIRN], 0.55); w.gene[G.LAND] = Math.max(w.gene[G.LAND], 0.6); w.gene[G.ZELL] = Math.max(w.gene[G.ZELL], 0.5); w.form = formVon(w.gene); w.name = ''; w.alter = Math.round(z.bereich(130, 500)); w.e = 0.8; trittBei(this, w, v, a, b); w.mutter = null; this.wesen.push(w); }
    this.schreibe(`Neue Siedler gehen an Land und finden nur Ruinen und Möwen. Sie nennen sich ${v.name}.`, 'volk');
  }

  zeitalterBestimmen() {
    if (this.ort !== null) return;
    const f = this.formenFrei, n = f.reduce((a, b) => a + b, 0);      // Quallen und Kraken machen noch keine Fischzeit
    let z = 0;
    if (this.menschen >= 5) {
      const best = this.voelker.reduce((m, v) => Math.max(m, v.stufe || 0), 0);
      const wissen = this.voelker.reduce((m, v) => Math.max(m, v.wissen), 0);
      z = wissen < 60 ? 5 : 6 + best;
    } else {
      for (let i = 1; i <= 4; i++) {
        let s = 0;
        for (let k = i; k < 7; k++) s += f[k];
        if (s >= Math.max(6, n * 0.2)) z = i;
      }
    }
    if (this.geist?.wach && this.menschen >= 5 && this.voelker.some((v) => kann(v, 'Computer'))) {
      if (!this.zweiAb) { let m = 0, v = 0; for (const w of this.wesen) if (w.volk >= 0) { if (w.linie === 1) m++; else if (w.linie === 2) v++; } if (v >= 8 && m + v >= this.menschen * 0.2) { this.zweiAb = this.takt; this.schreibe('Jeder Fünfte ist kein gewöhnlicher Mensch mehr. Beim Abendessen streiten sie, wer den Abwasch versteht.', 'zeit'); } }
      z = this.zweiAb ? 15 : 14;
    }
    if (z > this.hoechstes) {
      for (let i = this.hoechstes + 1; i <= Math.min(z, 6); i++) this.schreibe(NEU[i], 'zeit');
      this.hoechstes = z;
      this.signal('zeitalter', 0, 0, { zeitalter: z });
    }
    this.zeitalter = z;
    if (z >= 6 && this.jahrNull === null) this.jahrNull = this.jahr;   // mit der Sprache beginnt die Zeitrechnung
    if (z === 13 && !this.vollendet && this.ausbreitung > 0.8 && weltbevoelkerung(this) > 3000) this.vollende();
  }

  vollende() {
    const t = [0, 0, 0, 0, 0, 0];
    let glaube = 0, pop = 0;
    for (const v of this.voelker) { v.taten.forEach((x, i) => (t[i] += x)); glaube += v.glaube * v.pop; pop += v.pop; }
    glaube /= pop || 1;
    const s = t.reduce((a, b) => a + b, 1);
    const [name, text] = glaube > 0.72 ? ['Gläubige', 'Sie reisen zu den Sternen und danken dir dafür.']
      : t[5] / s > 0.2 ? ['Wehrhafte', 'Sie haben alles erobert, zuletzt sich selbst.']
      : t[2] / s > 0.26 ? ['Wissende', 'Sie verstehen die Welt, und sie fragen, wer du bist.']
      : t[4] / s > 0.19 ? ['Friedliche', 'Niemand hungert, niemand kämpft, niemand ist allein.']
      : ['Schaffende', 'Sie haben aus einer Insel eine Welt gebaut.'];
    this.vollendet = { name: `${name} Hochzivilisation`, text, takt: this.takt, jahr: this.jahr };
    this.schreibe(`Vollendet: eine ${name.toLowerCase()} Hochzivilisation. ${text}`, 'segen');
    this.signal('vollendet', 0, 0); this.geist = neuerGeist(this);
  }

  // Auf der Insel ist jede Figur genau ein Mensch, und mehr gibt es dort nicht. Die meisten leben später auf den Kontinenten: Die Zahl eines Landes ist Statistik.
  get inselbewohner() { if (this.ort !== null) return Math.round((this.erde.regionen[this.ort]?.ew || 0) * 1e6); let n = 0; for (const w of this.wesen) if (w.volk >= 0 && !w.tot) n++; return n; }
  get einwohner() { if (this.ort !== null) return this.haupt.einwohner; return Math.round(this.inselbewohner + weltbevoelkerung(this) * 1e6); }

  // Ein Geschoss schlägt ein, wenn das Land im Krieg steht
  beschuss() {
    const v = this.z.wahl(this.voelker); if (!v || v.haeuser.length < 2) return;
    const b = this.z.wahl(v.haeuser), x = b.x + this.z.bereich(-3, 3), z = b.z + this.z.bereich(-3, 3); let n = 0;
    for (const w of this.wesen) { const d = Math.hypot(w.x - x, w.z - z); if (w.tot) continue; if (d < 2.6 && this.z.chance(0.75)) { this.stirb(w, 'krieg'); n++; } else if (d < 18 && w.talent) { w.angst = klemme(w.angst + 0.6); w.re = { art: 'flucht', x, z, ab: this.takt + 1, rest: 26, text: this.z.wahl(['Deckung!', 'Kopf runter!', 'Sie schießen wieder!', 'In den Keller! Wir haben keinen Keller!']) }; } }
    v.haeuser = v.haeuser.filter((h) => h.typ === 'feuer' || Math.hypot(h.x - x, h.z - z) > 2.4 || this.z.chance(0.4)); this.gebaeudeVersion++; v.stimmung = klemme(v.stimmung - 0.03);
    this.signal('beschuss', x, z); if (n) this.schreibe(`Ein Geschoss schlägt ein und tötet ${menschenText(n, 'akk')}.`, 'zorn');
  }
  // Wetter, das aus dem Klima entsteht und nicht von Gott kommt
  unwetter(typ, x, z) {
    const g = this.gottNah, voelker = this.voelker.map((v) => v.glaube), zorn = this.zaehler.zorn, letzter = this.effekte.at(-1);
    loeseAus(this, typ, x, z); const neu = this.effekte.at(-1); if (neu && neu !== letzter) neu.wetter = true;
    this.gottNah = g; this.zaehler.zorn = zorn;
    this.voelker.forEach((v, i) => { v.glaube = voelker[i]; });
  }

  // ---------- Gott ----------
  // Was an einem Ort geschieht, trifft auch sein ganzes Land
  fernwirkung(typ) {
    const r = this.erde.regionen[this.ort]; if (!r) return; const gut = EREIGNISSE[typ].art === 'segen';
    r.ew *= 1 - ({ meteor: 0.6, seuche: 0.02, flut: 0.02, tsunami: 0.03, beben: 0.004, vulkan: 0.006, duerre: 0.015, eiszeit: 0.04, tornado: 0.0006, hurrikan: 0.001, waldbrand: 0.0005 }[typ] || 0); if (typ === 'seuche') r.seuche = 6;
    r.stimmung = klemme(r.stimmung + (gut ? 0.08 : -0.1)); r.glaube = klemme(r.glaube + 0.08);
    if (typ === 'meteor') this.haupt.effekte.push({ typ: 'impaktwinter', x: 0, z: 0, r: 0, rest: 800, dauer: 800 });
  }
  // region: Nummer der Weltregion, wenn Gott fern der Insel handelt
  // ziel: wen eine Tat des göttlichen Willens trifft ({ wesen, zweites, volk, gebot, … }, siehe wille.js)
  ereignis(typ, x = 0, z = 0, region = null, ziel = null) {
    if (region !== null) return weltEreignis(this, typ, region);
    const e = loeseAus(this, typ, x, z, false, ziel);
    if (e && !e.wille) {
      const gut = EREIGNISSE[typ].art === 'segen' ? 1 : -1;
      erlebe(this, typ, EREIGNISSE[typ].art, e.x, e.z, e.r);
      reagiere(this, typ, gut, e.x, e.z);
      urteile(this, gut > 0 ? 0.13 : typ === 'meteor' ? -0.5 : -0.16, e.r ? e.x : null, e.z, e.r * 3 + 25);
      deuteTat(this, gut, e.x, e.z, e.r);
      if (!EREIGNISSE[typ].ziel && this.ort === null) weltweit(this, typ);
      else if (this.ort !== null) this.fernwirkung(typ);
    }
    return e;
  }

  sprich(text, { x = 0, z = 0, wesen = null } = {}) {
    const d = deute(text, this), w = (wesen && this.wesen.find((o) => o.id === wesen)) || this.sprecher(x, z);
    const persoenlich = wesen !== null && w && w.id === wesen;
    this.zaehler.worte++;
    this.wende(d, { x, z, wesen: persoenlich ? w.id : null, volk: persoenlich && w.volk >= 0 ? w.volk : null });
    // Wen Gott anspricht, der vergisst es nie und erzählt es weiter
    if (w && w.erinnerung) {
      const kurz = text.length > 70 ? `${text.slice(0, 68)} …` : text;
      if (persoenlich) { erfahre(w, 'stimme', 1); w.verkuendet = 4; w.glaube = klemme(w.glaube + (d.ton === 'drohung' ? 0.12 : 0.22)); w.angst = klemme(w.angst + (d.ton === 'drohung' ? 0.7 : -0.5)); merke(this, w, `Die Stimme sprach zu mir: „${kurz}“`, 1); }
      else merke(this, w, `Die Stimme sprach: „${kurz}“`, 0.9);
    }
    d.text = text; if (persoenlich && w.char) d.charFolge = hoereGott(this, w, d);
    return { deutung: d, sprecher: w, ...antworte(this, d, w) };
  }

  wende(d, { x = 0, z = 0, wesen = null, volk = null } = {}) {
    const W = WILLE[d.absicht] || {};
    this.stimme = { absicht: d.absicht, tat: W.tat ?? -1, vorzeichen: d.verneint ? -1 : 1, kraft: 1, x, z, wesen, volk };
    this.gottNah = 1;
    for (const [gen, staerke] of Object.entries(W.gene || {})) {
      this.wille[G[gen]] = klemme(this.wille[G[gen]] + staerke * (d.verneint ? -1 : 1), -0.02, 0.02);
    }
    if (d.absicht === 'opfer') d.folge = verlangeOpfer(this, volk);
    if (d.staat) d.folge = befiehlStaat(this, d.staat, volk);
    if (d.absicht === 'frieden') this.friedenswille = 0.012;
    if (d.absicht === 'kampf') this.friedenswille = -0.014;
    for (const v of this.voelker) {
      if (volk !== null && v.id !== volk) continue;
      const mehr = d.ton === 'drohung' ? 0.05 : d.ton === 'trost' ? 0.06 : 0.025;
      v.glaube = klemme(v.glaube + mehr * (1 - v.glaube));
      for (const w of this.wesen) if (w.volk === v.id && w.glaube !== undefined) { w.glaube = klemme(w.glaube + mehr * 1.6 * (1 - w.glaube)); if (d.ton === 'drohung') w.angst = klemme(w.angst + 0.35); else if (d.ton === 'trost') w.angst *= 0.4; }
      v.stimmung = klemme(v.stimmung + (d.ton === 'drohung' ? -0.08 : d.ton === 'trost' ? 0.1 : 0.01));
    }
    this.signal('stimme', x, z, { ton: d.ton });
    for (const r of this.ort === null ? this.erde.regionen : [this.erde.regionen[this.ort]]) if (r) { r.glaube = klemme(r.glaube + (d.ton === 'neutral' ? 0.02 : 0.05)); r.stimmung = klemme(r.stimmung + (d.ton === 'trost' ? 0.08 : d.ton === 'drohung' ? -0.06 : 0)); }
    urteile(this, d.ton === 'trost' ? 0.07 : d.ton === 'drohung' ? -0.08 : 0.01);
    if (!d.ereignis) reagiere(this, d.absicht === 'kommt' ? 'kommt' : d.absicht === 'licht' ? 'licht' : d.ton === 'neutral' ? 'stimme' : d.ton, d.ton === 'trost' ? 1 : d.ton === 'drohung' ? -1 : 0, x, z, volk, wesen);
    if (d.beende) d.beendet = d.beende.filter((typ) => beende(this, typ));
    if (d.ereignis && EREIGNISSE[d.ereignis]) this.ereignis(d.ereignis, x, z, null, d.ziel ? { ...d.ziel, wesen: d.ziel.namen ? null : wesen } : null);
  }

  // Wer antwortet? Am liebsten jemand Gläubiges in der Nähe der Stelle, zu der du sprichst.
  sprecher(x, z) {
    let best = null, bw = -1e9;
    for (const w of this.wesen) {
      const v = w.volk >= 0 ? this.volk(w.volk) : null;
      const p = (w.char ? 12 : 0) + (v ? 60 + v.glaube * 20 : w.form * 6) - Math.hypot(w.x - x, w.z - z) * 0.5 + w.gene[G.HIRN] * 8;
      if (p > bw) { bw = p; best = w; }
    }
    return best;
  }

  bete() {
    for (const g of this.gebete) {
      g.frist -= 120;
      if (g.frist > 0) continue;
      const v = this.volk(g.volk);
      if (v && g.wunsch) { v.glaube = klemme(v.glaube - 0.05); v.gottesbild = klemme((v.gottesbild || 0) - 0.05, -1, 1); }
    }
    this.gebete = this.gebete.filter((g) => g.frist > 0 && this.volk(g.volk));
    if (this.gebete.length >= 2 || !this.voelker.length || !this.z.chance(0.3)) return;
    const v = this.z.wahl(this.voelker);
    if (!kann(v, 'Feuer') || this.gebete.some((g) => g.volk === v.id)) return;
    const leute = this.wesen.filter((w) => w.volk === v.id && w.linie !== 1);
    if (!leute.length) return;
    const w = this.z.wahl(leute), krank = leute.filter((o) => o.krank).length;
    let wunsch = null;
    if (krank > 2) wunsch = 'heilung';
    else if (v.nahrung < v.pop * 0.5) wunsch = this.trocken > 0.2 ? 'regen' : 'manna';
    else if (this.trocken > 0.2) wunsch = 'regen';
    else if (v.imKrieg) wunsch = 'frieden';
    else if (v.pop < 12) wunsch = 'fruchtbarkeit';
    else if (this.z.chance(0.3)) wunsch = 'funke';
    else if (!this.z.chance(v.glaube)) return;
    this.gebete.push({ id: this.naechsteId++, volk: v.id, wesen: w.id, name: w.name, volkName: v.name, wunsch, text: gebetText(this.z, v, wunsch), frist: 900 });
  }

  erhoere(id) {
    const g = this.gebete.find((o) => o.id === id);
    if (!g) return;
    this.gebete = this.gebete.filter((o) => o !== g);
    const v = this.volk(g.volk);
    if (!v || !g.wunsch) return;
    this.zaehler.erhoert++;
    if (g.wunsch === 'opfer') { this.signal('opferannahme', v.altar?.x ?? v.x, v.altar?.z ?? v.z); nimmAn(this, v); reagiere(this, 'erhoert', 1, v.x, v.z, v.id); return; }
    if (g.wunsch === 'frieden') {
      this.wende({ absicht: 'frieden', ton: 'trost' }, { x: v.x, z: v.z });
      for (const o of this.voelker) if (v.krieg[o.id]) v.beziehung[o.id] = o.beziehung[v.id] = -0.2;
    } else this.ereignis(g.wunsch, v.x, v.z);
    v.glaube = klemme(v.glaube + 0.16);
    for (const w of this.wesen) if (w.volk === v.id && w.glaube !== undefined) w.glaube = klemme(w.glaube + (w.id === g.wesen ? 0.4 : 0.14));
    const beter = this.wesen.find((w) => w.id === g.wesen);
    if (beter) merke(this, beter, 'Ich habe gebetet, und ich wurde erhört.', 1);
    if (beter?.char) { beter.char.zug.treue = klemme(beter.char.zug.treue + 0.2); beter.char.ruhm += 2; beter.char.tagebuch.push({ jahr: this.jahr, text: 'Ich habe gebeten, und der Himmel hat geantwortet.' }); }
    v.stimmung = klemme(v.stimmung + 0.12);
    v.gottesbild = klemme((v.gottesbild || 0) + 0.15, -1, 1);
    reagiere(this, 'erhoert', 1, v.x, v.z, v.id);
    this.schreibe(`Du erhörst das Gebet von ${g.name} (${v.name}).`, 'segen');
  }

  // Ein Opfer ablehnen
  verschmaehen(id) {
    const g = this.gebete.find((o) => o.id === id); if (!g) return;
    this.gebete = this.gebete.filter((o) => o !== g); const v = this.volk(g.volk); if (!v) return;
    verschmaehe(this, v); reagiere(this, 'drohung', -1, v.x, v.z, v.id);
  }

  // ---------- Speichern ----------
  sichern() {
    const rund = (a, n = 1000) => Array.from(a, (x) => Math.round(x * n) / n);
    const d = { version: 3, saat: this.saat };
    for (const k of FELDER) if (k !== 'erde' || this.ort === null) d[k] = this[k];
    if (this.ort !== null) d.ort = this.ort; if (this.geist) d.geist = { ...this.geist, w: pack(this.geist.w), ring: [], eM: rund(this.geist.eM), mM: rund(this.geist.mM) };
    Object.assign(d, {
      zufall: this.z.s, wille: rund(this.wille, 1e6), nahrung: rund(this.welt.nahrung, 100), krater: this.welt.krater, quellen: this.welt.quellen, gruen: this.welt.gruen,
      neugeboren: this.geboren.length, wesen: [...this.wesen, ...this.geboren].map((w) => ({
        ...w, ich: packeIch(w.ich), drin: undefined, band: undefined, bez: w.volk >= 0 ? packeBez(w, this.takt) : w.bez?.length ? w.bez : undefined, liebe: w.volk >= 0 ? undefined : w.liebe || undefined, seit: w.volk >= 0 ? undefined : w.seit || undefined, wahr: merkNr(this, w), mein: undefined, rat: undefined, ein: undefined, verd: undefined, p: undefined, px: undefined, pz: undefined, schau: undefined, tat: -1,
        x: +w.x.toFixed(3), z: +w.z.toFixed(3), gene: rund(w.gene), hirn: pack(w.hirn), kultur: pack(w.kultur), ...(w.talent && { talent: rund(w.talent), koennen: rund(w.koennen) }),
      })),
    });
    return JSON.stringify(d);
  }
  static laden(json, haupt = null) {
    const d = JSON.parse(json);
    if (d.version !== 2 && d.version !== 3) throw new Error('Unbekannter Spielstand');
    const s = new Simulation(d.saat, d.ort ?? null, haupt, true);
    for (const k of FELDER) if (d[k] !== undefined) s[k] = d[k];
    s.z.s = d.zufall;
    s.wille = new Float32Array(GENE); s.wille.set(d.wille);
    for (const k of d.krater) s.welt.narbe(k);
    s.welt.quellen = d.quellen || [];
    s.welt.grenzenNeu(d.gruen);
    s.welt.nahrung = Float32Array.from(d.nahrung);
    s.wesen = d.wesen.map((w) => Object.assign(leeresWesen(), w, { px: w.x, pz: w.z, gene: ergaenze(w.gene, w.art), hirn: bette(auspack(w.hirn)), kultur: auspack(w.kultur), ...(w.talent && { talent: Float32Array.from(w.talent), koennen: Float32Array.from(w.koennen) }) }));
    // Alte Stände kennen keine Persönlichkeit: Sie entsteht aus id und Saat, ohne den Zufallsstrom der Welt zu berühren
    for (const w of s.wesen) { if (w.ich) w.ich = entpackeIch(w.ich); else geburt(s, w); if (w.volk >= 0) entpackeBez(w, w.bez, s.takt); }
    if (!d.vorhaben) { for (const w of s.wesen) if (w.char) uebernimmChar(s, w); s.schonBis = s.takt + 5000; } nachLaden(s);
    // Alte Stände kennen keine Arten: je Form eine, Menschen und Aufrechte gehören zusammen
    if (!d.arten) { if (s.wesen.length) { s.arten = []; s.naechsteArt = 1; } else for (const a of s.arten) a.n = a.wild = a.hoch = 0; const je = new Map(); for (const w of s.wesen) { const k = w.volk >= 0 ? 5 : Math.min(w.form, 5); if (s.ort !== null) { w.sippe = w.volk >= 0 ? 0 : -1 - k; continue; } if (!je.has(k)) je.set(k, neueArt(s, w.gene, k, null, 0)); const a = je.get(k); w.sippe = a.id; a.n++; a.hoch = a.n; } if (s.voelker.length && je.has(5)) { s.menschenArt = [je.get(5).id]; s.menschAb = -1e6; } }
    if (d.neugeboren) s.geboren = s.wesen.splice(-d.neugeboren);      // Sie kommen erst im nächsten Takt dazu
    if (d.geist) s.geist = { ...d.geist, w: auspack(d.geist.w) }; else if (s.vollendet && s.ort === null) s.geist = neuerGeist(s);
    s.signale.length = 0;
    s.gebaeudeVersion = 1;
    s.ordne();
    s.zaehle(false); zaehleArten(s);
    if (!d.erde && s.ort === null) ausAltemStand(s);
    return s;
  }
}
export { EREIGNISSE, G, formVon, STUFE_AB };
export { gedanke, staerke } from './seele.js';
export { gottesbild } from './reaktion.js';
export { MAROTTEN, marotte } from './humor.js';
export { STAATEN, staat, wunschStaat } from './politik.js';
export { ernaehrungText } from './nahrung.js';
export { ARTEN, saurierzeit } from './saurier.js';
export { charaktere, rollenName, voller, wesenText, beziehungen, moeglichkeiten, entschliesse, ENTSCHLUESSE, ZUEGE, ZUG_NAMEN } from './charakter.js';
export { sichtbar, REGIONEN, welt, imKrieg, reichBei, INSEL_VOLL } from './weltreiche.js';
export { loeseZufall, ZUFAELLE, zufallMeldung } from './zufaelle.js';   // T11 Zufälle
