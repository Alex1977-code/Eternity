import * as THREE from 'three';
import { Simulation, ZEITALTER, EREIGNISSE, STUFE_AB, gedanke, gottesbild, REGIONEN, staat, charaktere, rollenName, voller, entschliesse } from './sim/simulation.js';
import { gesetzText } from './sim/politik.js'; import { PLATZ } from './sim/grundriss.js';
import { STUFEN, TECHNIK } from './sim/volk.js';
import { ernaehrungText, vorratGrenze } from './sim/nahrung.js';
import { uhr, tag, uhrText, TAGESZEIT, stelleUhr, STUNDE } from './sim/tagesablauf.js';
import { rufname } from './sim/persoenlichkeit.js';
import { U, ursprung, mitte, BREITE, LAENGE, ERDMATRIX } from './welt/gemeinsam.js';
import { lies, schreib, loesche, ersetze, reihe, gehoert, landSaat, bewahreAlt, bewahreVorige, alteWelten, alteWelt } from './ui/speicher.js';
import { Erde } from './welt/erde.js';
import { Insel } from './welt/insel.js';
import { WesenBild } from './welt/wesen.js';
import { Bauten } from './welt/bauten.js';
import { Effekte, SANFT } from './welt/effekte.js';
import { Blick, WEIT } from './welt/kamera.js';
import { Ton } from './ui/ton.js';
import { Chor } from './ui/chor.js';
import { Naehemusik, Sprecher } from './ui/naehe.js';
import { SprachKI } from './ui/sprachki.js';
import { SYMBOLE } from './ui/symbole.js';
import { Stammbaum } from './ui/stammbaum.js';
import { Steckbrief } from './ui/steckbrief.js';
import { Bewohner } from './ui/bewohner.js';
import { Blasen } from './ui/blasen.js';
import { artName } from './ui/person.js';
import { WilleWahl } from './ui/wille.js';
import { Weltbild, regionBei, regionKarte, leute, lokal, naheInsel } from './ui/weltbild.js';
import { fernerEinschlag } from './sim/weltreiche.js';
import { EffectComposer } from './vendor/postprocessing/EffectComposer.js';
import { RenderPass } from './vendor/postprocessing/RenderPass.js';
import { UnrealBloomPass } from './vendor/postprocessing/UnrealBloomPass.js';
import { OutputPass } from './vendor/postprocessing/OutputPass.js';
import { Schatten, Film } from './welt/bildwerk.js'; import { schein } from './welt/schein.js';
import { GUETE, Regler, WAHL, wahl, merkeWahl, touch } from './welt/guete.js';
import { malQr } from './ui/qr.js';
import { ZufallBild } from './welt/zufaelle.js'; import { Zufallmeldung } from './ui/zufallmeldung.js'; import { zufallMeldung } from './sim/zufaelle.js';   // T11 Zufälle
import { ladeFotos } from './welt/foto.js';
import { bildpuffer } from './welt/geraet.js';
import { Vorwaermer } from './ui/vorwaermen.js';
import { Bildtakt } from './ui/bildtakt.js';
import { listenTasten, knopfLos, wischSchutz, sanftSchalter, sichten } from './ui/bedienung.js';

const $ = (s) => document.querySelector(s), neuEl = (t, k, text) => { const e = document.createElement(t); if (k) e.className = k; if (text !== undefined) e.textContent = text; return e; };
// Schmale oder flache Bildschirme bekommen das Handy-Layout
const schmal = matchMedia('(max-width: 820px), (max-height: 520px), (pointer: coarse) and (max-width: 1000px)'); let handy = schmal.matches;
const layout = () => { handy = schmal.matches; document.body.classList.toggle('handy', handy); }; layout(); schmal.addEventListener('change', layout);
// Wie viel Rand die Bedienung gerade verdeckt: links, rechts, oben, unten
// Auf dem Handy kommt das offene Blatt dazu: hochkant unten, quer rechts
const blattOffen = () => handy && (!!document.body.dataset.blatt || auswahl !== null || region !== null), mitBlatt = (r) => { if (blattOffen()) { if (innerWidth > innerHeight) r.r = innerWidth * 0.5; else r.u = innerHeight * 0.64; } return r; };
// Unterkante der Gebetskarten: Blasen und Namen bleiben auf dem Handy darunter
let kartenEnde = 0, kartenUhr = 0, sperren = [];
const karten = (dt) => { if ((kartenUhr -= dt) < 0) { kartenUhr = 0.3; kartenEnde = handy && innerHeight > innerWidth && $('#gebete').firstElementChild ? $('#gebete').getBoundingClientRect().bottom : 0; sperren = tafeln(); } return kartenEnde; };
// Was an Tafeln gerade sichtbar ist, als [links, oben, rechts, unten]. Sprechblasen weichen ihnen aus
const tafeln = () => [...document.querySelectorAll('#zeit, .gebet, #zufall, #wille, #ziel, #steuer, #sprechen, #chorzeile, #maechte, #rechts > section, #gespraech:not(.alt)')].map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height).map((r) => [r.left, r.top, r.right, r.bottom]);
const rand = () => (handy ? mitBlatt({ l: 46, r: 46, o: Math.max(100, kartenEnde + 8), u: 170 }) : { l: 350, r: 345, o: 60, u: 110 });
const SPEICHER = 'eternity-welt', TAKT = 10, TEMPI = [0, 1, 3, 10, 30];

// ---------- 3D ----------
const flaeche = $('#flaeche');
const renderer = new THREE.WebGLRenderer({ canvas: flaeche, antialias: !touch /* APP: Geglättet wird im Puffer, doppelt kostet auf dem Handy nur Speicher */, powerPreference: 'high-performance' });
const regler = new Regler((px) => { renderer.setPixelRatio(px); groesse(); }); renderer.setPixelRatio(regler.px); Insel.halb = !renderer.extensions.has('OES_texture_float_linear');
renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1.55;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const szene = new THREE.Scene(); await ladeFotos(renderer).catch((e) => { $('#laden').textContent = `Die Fotos konnten nicht geladen werden: ${e.message}`; throw e; });
const kamera = new THREE.PerspectiveCamera(42, 1, 1, 30000);
const sonne = new THREE.DirectionalLight(0xffffff, 3); sonne.castShadow = true; sonne.shadow.mapSize.set(GUETE.schatten, GUETE.schatten); sonne.shadow.bias = -0.0004; sonne.shadow.normalBias = 0.12;
Object.assign(sonne.shadow.camera, { left: -78, right: 78, top: 78, bottom: -78, near: 20, far: 340 });
const himmelslicht = new THREE.HemisphereLight(0x9fb4d8, 0x3a332a, 0.2);
szene.add(sonne, sonne.target, himmelslicht);
szene.fog = new THREE.FogExp2(0x8fb0cc, 0);

const puffer = new THREE.WebGLRenderTarget(16, 16, bildpuffer(renderer, GUETE.msaa));      // APP: nur, was das Gerät kann
const komposition = new EffectComposer(renderer, puffer), gluehen = new UnrealBloomPass(new THREE.Vector2(16, 16), 0.26, 0.6, 1.25), verschattung = new Schatten(kamera, GUETE.ao), film = new Film();
komposition.addPass(new RenderPass(szene, kamera)); komposition.addPass(verschattung); if (GUETE.bloom) komposition.addPass(gluehen); komposition.addPass(new OutputPass()); komposition.addPass(film);

const ton = new Ton(), ki = new SprachKI(), chor = new Chor(ton), nahmusik = new Naehemusik(ton, chor), sprecher = new Sprecher(ton, chor);
// sim: der Schauplatz, den man gerade sieht. haupt: die Insel mit der Weltgeschichte. orte: alle bewohnten Länder
let sim = new Simulation(Math.floor(Math.random() * 1e9)), haupt = sim, laeuft = false, tempo = 1, rest = 0, auswahl = null, zielen = null, an = null;
const erde = new Erde(szene, renderer, () => { $('#laden').textContent = ''; });
const insel = new Insel(szene), wesen = new WesenBild(szene), bauten = new Bauten(szene), effekte = new Effekte(szene, sim, ton), blick = new Blick(kamera, flaeche, sim.welt);
const zufall = new ZufallBild(szene, bauten, effekte); wesen.zufall = zufall; wesen.bord = zufall.bord; zufall.insel = insel;   // T11 Zufälle
let bauVersion = -1, bauUhr = 0, pflanzUhr = 0; const versatz = { x: 0, y: 0 };

effekte.zeichen.orte = wesen.orte; effekte.gewalten.natur.verbinde(renderer, komposition, kamera);
const orte = new Map();
function landeinstellung(s) { U.uLandOrt.value = s.ort === null ? 0 : 1; U.uWueste.value = s.welt.land?.wueste || 0; U.uGruen.value = s.welt.land?.gruen ?? 1; }
// Den Schauplatz wechseln: Aus der Höhe wird der Ursprung der Szene verlegt, dann übernimmt die Simulation des Landes
function reise(i) {
  const ziel = i === null ? haupt : orte.get(i); if (!ziel || ziel === sim) return !!ziel;
  blick.umsetzen(() => { const b = i === null ? BREITE : REGIONEN[i].breite, l = i === null ? LAENGE : REGIONEN[i].laenge; erde.lauf += l - mitte.laenge; ursprung(b, l); });
  sim.signale.length = 0; sim.auge = null; sim = ziel; if (i !== null) stelleUhr(sim, haupt, (REGIONEN[i].laenge - LAENGE) * 180 / Math.PI); for (const w of sim.wesen) { w.px = w.x; w.pz = w.z; } effekte.setze(sim); landeinstellung(sim); blick.welt = sim.welt; insel.baue(sim); insel.nahrung(); bauVersion = -1; rest = 0; waehleAus(null); sprichAn(null); zielAus(); chronikStand = null; gebetStand = voelkerStand = null; $('#gespraech').replaceChildren(); oberflaeche(); return true;
}
// Jedes besiedelte Land bekommt seinen Ort. Einer kostet einen kurzen Ruck, deshalb nacheinander und möglichst dann, wenn der Blick gerade ruht
let ortUhr = 0, ortWartet = 0; const ortNicht = new WeakMap();      // Welt -> Länder, deren Aufbau gescheitert ist
function orteAnlegen(dt) {
  if ((ortUhr -= dt) > 0) return; const fehlt = REGIONEN.findIndex((r, i) => haupt.erde.regionen[i] && !orte.has(i) && !ortNicht.get(haupt)?.has(i)); if (fehlt < 0) { ortUhr = 1; return; }
  if ((blick.flug || blick.zeiger.size || blick.tasten.size) && (ortWartet += dt) < 8) return; ortWartet = 0; ortUhr = 0.9; neuesLand(fehlt);
}
// Ein einzelnes Land darf nie das ganze Spiel anhalten
function neuesLand(i) { try { orte.set(i, new Simulation(landSaat(haupt.saat, i), i, haupt)); return true; } catch (e) { console.error(`Land ${i} (${REGIONEN[i].name}) ließ sich nicht anlegen:`, e); if (!ortNicht.has(haupt)) ortNicht.set(haupt, new Set()); ortNicht.get(haupt).add(i); return false; } }
// Die übrigen Länder leben im Hintergrund weiter, reihum und mit fester Rechenzeit je Bild
// Das Guthaben wächst mit der Zeit: Auf langsamen Geräten kosten sie so nie mehr als einen kleinen Teil jeder Sekunde
let reihum = 0, guthaben = 0;
function hintergrund(dt) {
  guthaben = Math.min(8, guthaben + dt * 1000 * (regler.eng ? 0.04 : 0.15)); if (guthaben <= 0) return;
  const alle = [...orte.values()].filter((o) => o !== sim); if (!alle.length) return; const t0 = performance.now(), ende = t0 + Math.min(handy ? 4 : 2.5, guthaben);
  do { const o = alle[reihum++ % alle.length]; o.schritt(); o.signale.length = 0; } while (performance.now() < ende);
  guthaben -= performance.now() - t0;
}
// Wer aus dem All auf ein Land zufliegt, landet dort von selbst
function ankunft() {
  if (blick.flug || blick.dist > 2300) return; const n = blick.fokus, hier = sim.ort === null ? naheInsel(n) < 0.12 : lokal(sim.ort).angleTo(n) < 0.12; if (hier) return;
  if (naheInsel(n) < 0.16) { reise(null); return; } const i = regionBei(n); if (i !== null && orte.has(i) && i !== sim.ort) { const d = blick.distZ; if (reise(i)) blick.zu(0, 0, Math.min(d, 900), 1.2); }
}
function setzeWelt(s, neueOrte = null) {
  if (s.ort === null) { haupt = s; stammbaum.wahl = null; stammbaum.sim = s; orte.clear(); if (neueOrte) for (const o of neueOrte) orte.set(o.ort, o); if (mitte.breite !== BREITE || mitte.laenge !== LAENGE) blick.umsetzen(() => { erde.lauf += LAENGE - mitte.laenge; ursprung(BREITE, LAENGE); }); }
  sim = s; erde.stelle(uhr(s)); landeinstellung(s); effekte.setze(s); blick.welt = s.welt; insel.baue(s); insel.nahrung(); bauVersion = -1; rest = 0; waehleAus(null); sprichAn(null); zielAus(); chronikStand = null; gebetStand = voelkerStand = null; if (region !== null) zeigeRegion(null); ki.verlauf = []; $('#gespraech').replaceChildren();
}

function groesse() { const b = innerWidth, h = innerHeight; renderer.setSize(b, h, false); komposition.setPixelRatio(renderer.getPixelRatio()); komposition.setSize(b, h); kamera.aspect = b / h; kamera.fov = b < h ? 62 : 42; kamera.updateProjectionMatrix(); }
addEventListener('resize', groesse); groesse();

const warm = new THREE.Color(0xff9a55), weiss = new THREE.Color(0xfff3e0), mond = new THREE.Color(0x7f9fd8);
function licht() {
  const s = U.uSonne.value, staub = 1 - 0.93 * U.uDunkel.value, hoch = s.y, tag = THREE.MathUtils.smoothstep(hoch, -0.06, 0.25), trueb = 1 - 0.6 * U.uNass.value - 0.35 * U.uLava.value;
  if (hoch > -0.05) { sonne.position.copy(s).setY(Math.max(s.y, 0.07)).normalize().multiplyScalar(170); sonne.color.copy(warm).lerp(weiss, THREE.MathUtils.smoothstep(hoch, 0.02, 0.4)); sonne.intensity = 5.2 * tag * trueb * staub; }
  else { sonne.position.set(-60, 130, 70); sonne.color.copy(mond); sonne.intensity = 1.35 * staub * THREE.MathUtils.smoothstep(-hoch, 0.05, 0.2); }      // heller Mond: Die halbe Zeit ist Nacht, und man soll ihr zusehen können
  // Dunst wie auf der Erdkugel, damit Nahes und Fernes zusammenpassen
  { const h = U.uKamHoehe.value, t = THREE.MathUtils.smoothstep(hoch, -0.14, 0.22), w = THREE.MathUtils.smoothstep(hoch, 0.02, 0.4), f = szene.fog.color; f.setRGB(0.92 + (0.34 - 0.92) * w, 0.40 + (0.54 - 0.40) * w, 0.17 + (0.80 - 0.17) * w).multiplyScalar(t).addScalar(0.012); f.lerp(new THREE.Color(0.13, 0.06, 0.028).multiplyScalar(0.25 + 0.75 * t), U.uDunkel.value * 0.95); szene.fog.density = h < 2600 ? 0.0015 * Math.exp(-h / 840) : 0; }
  const fin = effekte.gewalten.finster; renderer.toneMappingExposure = 1.55 * (1 - 0.35 * fin * tag); sonne.intensity *= 1 - 0.85 * fin;
  effekte.gewalten.natur.licht(sonne);
  szene.environmentIntensity = 1.0; himmelslicht.intensity = 0.5 * (1 - tag) + 0.06 + Math.min(0.5, effekte.blitzSicht * 0.5) + U.uDunkel.value * 0.18;
  // Schattenkarte folgt dem Blick: nah dran scharf, von oben die ganze Insel
  const o = blick.ort, weit = THREE.MathUtils.clamp(blick.dist * 1.05, 13, 80), k = weit >= 79 ? 0 : 1, sk = sonne.shadow.camera, raster = weit * 2 / GUETE.schatten, mx = Math.round(o.x * k / raster / 16) * raster * 16, mz = Math.round(o.z * k / raster / 16) * raster * 16;
  if (Math.abs(sk.right - weit) > weit * 0.04) { sk.left = sk.bottom = -weit; sk.right = sk.top = weit; sk.updateProjectionMatrix(); sonne.shadow.normalBias = 0.02 + weit * 0.0012; }
  const y = k && Math.hypot(mx, mz) < 95 ? Math.max(0, sim.welt.h(mx, mz)) : 0; sonne.target.position.set(mx, y, mz); sonne.position.add(sonne.target.position);
}

// ---------- Was man hier gerade hört ----------
let hoerUhr = 0; const hoer = { kueste: 60, wald: 0, dorf: 0, leute: 0, feuer: 0, bau: 0, stufe: 0, tiere: 0, volk: null };
function hoere(dt) {
  if ((hoerUhr -= dt) < 0) {
    hoerUhr = 0.4; const o = blick.ort, w = sim.welt, r = 12 + blick.dist * 0.35; let k = 60; for (let a = 0; a < 6.28; a += 0.5) for (let d = 0; d < 48; d += 4) if (w.h(o.x + Math.cos(a) * d, o.z + Math.sin(a) * d) < 0.2) { k = Math.min(k, d); break; }
    const nah = (q) => Math.hypot(q.x - o.x, q.z - o.z) < r; let gr = 0, n = 0; for (let a = 0; a < 6.28; a += 0.7) { gr += w.essen(o.x + Math.cos(a) * r * 0.5, o.z + Math.sin(a) * r * 0.5) * (w.h(o.x + Math.cos(a) * r * 0.5, o.z + Math.sin(a) * r * 0.5) > 1 ? 1 : 0); n++; }
    const zahl = new Map(); for (const q of sim.wesen) if (q.volk >= 0 && nah(q)) zahl.set(q.volk, (zahl.get(q.volk) || 0) + 1); const wer = [...zahl].sort((a, b) => b[1] - a[1])[0]; hoer.volk = wer ? sim.volk(wer[0]) : null;
    const h = sim.voelker.flatMap((v) => v.haeuser.filter(nah).map((b) => ({ b, v }))); Object.assign(hoer, { kueste: k, wald: Math.min(1, gr / n * 1.3), dorf: Math.min(1, h.length / 12), leute: Math.min(1, sim.wesen.filter((q) => q.volk >= 0 && nah(q)).length / 22), feuer: h.some(({ b }) => b.typ === 'feuer') ? 1 : 0, bau: h.some(({ b }) => b.bau < 1) ? 1 : 0, stufe: h.reduce((m, { v }) => Math.max(m, v.stufe || 0), 0), tiere: sim.wesen.filter((q) => q.form === 4 && q.volk < 0 && nah(q)).length });
  }
  ton.umgebung(tempo ? dt : 0, { ...hoer, hoehe: U.uKamHoehe.value, nass: U.uNass.value, eis: U.uEis.value, nacht: U.uNacht.value, lava: U.uLava.value, beben: Math.min(1, effekte.beben), brand: U.uBrand.value.w, dunkel: U.uDunkel.value, leben: sim.zeitalter });
  // Von Nahem: erhabene Musik, und wer eine Sprechblase hat, ist auch zu hören
  const nahbei = { laeuft, tempo, sim, dist: blick.dist, fern: blick.ort.fern, volk: hoer.volk, handy, unheil: Math.max(U.uDunkel.value, Math.min(1, effekte.beben), U.uLava.value * 0.8, U.uBrand.value.w * 0.7), blasen, B: flaeche.clientWidth, H: flaeche.clientHeight }; sprecher.bild(dt, nahbei); nahmusik.bild(dt, nahbei);
}

// ---------- Schleife ----------
let zuletzt = performance.now(), uiUhr = 0, speicherUhr = 0, bildNr = 0;
function bild(jetzt) {
  requestAnimationFrame(bild); if (document.hidden) return;
  menueOffen = !laeuft ? false : $('#menue').open; stammbaumVoll = handy && $('#stammbaum').open;
  if (!takt.darf(jetzt, { titel: !laeuft, pause: !tempo, menue: menueOffen || stammbaumVoll, flug: !shader.fertig || !!blick.flug || blick.zeiger.size > 0 || blick.tasten.size > 0 || Math.abs(blick.distZ / blick.dist - 1) > 0.004 || Math.abs(blick.winkelZ - blick.winkel) > 0.002 && laeuft })) return;
  if (!shader.fertig) { zuletzt = jetzt; wesen.baueKoerper(5); if (laeuft !== warmLauf) { warmLauf = laeuft; male(0); } return; }      // Die Shader entstehen noch: Das Standbild bleibt, die Seite reagiert
  const dt = Math.min(0.1, Math.max(0, (jetzt - zuletzt) / 1000)); zuletzt = jetzt;
  if (laeuft && tempo && !menueOffen) tempoMessen(dt); const t0 = performance.now(); male(dt); regler.takt = Math.min(regler.takt, takt.geraet / 1000); if (takt.voll) regler.miss(dt, (performance.now() - t0) / 1000); else regler.leere();
}
// Gezeichnet wird nur, so oft es nötig ist (ui/bildtakt.js). Solange das Menü offen ist, steht die Welt
const takt = new Bildtakt(touch); let menueOffen = false, stammbaumVoll = false, warmLauf = null;
for (const z of ['pointerdown', 'pointermove', 'touchmove', 'wheel', 'keydown', 'resize', 'scroll']) addEventListener(z, () => takt.regung(performance.now()), { capture: true, passive: true });
function male(dt) {
  U.uZeit.value += dt;
  if (laeuft && tempo && !menueOffen) {
    rest += dt * TAKT * tempo;
    const ende = performance.now() + 14;
    while (rest >= 1) { sim.schritt(); geschafft++; if (sim !== haupt) { haupt.schritt(); haupt.signale.length = 0; } rest--; if (performance.now() > ende) { rest = Math.min(rest, 0.99); break; } }
  }
  if (laeuft) { if (!menueOffen) { orteAnlegen(dt); if (tempo) hintergrund(dt); } ankunft(); }
  const a = Math.min(1, rest); hinsehen();
  effekte.laeuft = laeuft && tempo > 0; effekte.tempo = tempo;
  effekte.anteil = laeuft && tempo ? a : 0;
  if (laeuft) for (const s of sim.signale) if (s.typ === 'zufall') zufallInfo.signal(sim, s);   // T11 Zufälle
  for (const s of sim.signale.splice(0)) if (laeuft) effekte.signal(s);
  chor.bild(dt, { sim, laeuft, tempo, kam: kamera.position, boden: (x, z) => effekte.boden(x, z), zeit: U.uZeit.value, fern: blick.ort.fern });      // Andacht: Melodie, Chor, Textzeile
  if (effekte.verwuesten) { insel.verwueste(effekte.verwuesten.x, effekte.verwuesten.z, effekte.verwuesten.weg ?? 19, effekte.verwuesten.kahl ?? 50); effekte.verwuesten = null; }

  if ((sim.welt.version || 0) !== insel.version) insel.baue(sim);
  if ((pflanzUhr -= dt) < 0) { pflanzUhr = 0.35; insel.kamera.copy(kamera.position); insel.ziel.set(blick.ort.x, blick.hoch || 0, blick.ort.z); insel.nahrung(); insel.pflanzen(false); }
  if (sim.gebaeudeVersion !== bauVersion || (bauUhr -= dt) < 0) { bauUhr = 0.5; bauVersion = sim.gebaeudeVersion; bauten.aktualisiere(sim); effekte.rauchQuellen = bauten.rauch; effekte.rampen = bauten.rampen; }

  erde.sonne(dt, laeuft ? uhr(sim) + a / STUNDE : null, laeuft ? tempo : 1); U.uNacht.value = Math.max(U.uNacht.value, effekte.gewalten.finster * 0.85);      // Bei der Finsternis gehen die Lichter an
  // Verdeckt ein Blatt einen Teil des Bildes, rückt die Mitte in den freien Teil
  { const B = flaeche.clientWidth, H = flaeche.clientHeight, zu = blattOffen(), quer = B > H; const g = Math.min(1, dt * 6); versatz.x += ((zu && quer ? 0.24 : 0) - versatz.x) * g; versatz.y += ((zu && !quer ? 0.23 : 0) - versatz.y) * g; if (versatz.x > 0.002 || versatz.y > 0.002) kamera.setViewOffset(B, H, versatz.x * B, versatz.y * H, B, H); else if (kamera.view?.enabled) kamera.clearViewOffset(); }
  zufallInfo.bild(dt, sim); blick.bild(dt, effekte.beben, wesen.orte);
  insel.wiese(blick.ort.x, blick.ort.z, blick.ort.fern ? 1e9 : blick.dist);
  effekte.bild(dt, kamera, erde, renderer.domElement.height);
  // Aus dem All ist die Insel kleiner als ein Daumennagel: Dort genügen neue Figuren und Schatten in jedem vierten Bild
  const voll = blick.dist < 2600 || bildNr++ % 4 === 0 || wesen.sim !== sim; renderer.shadowMap.autoUpdate = voll;
  zufall.vor(sim, a); if (voll) wesen.bild(sim, a, U.uZeit.value, blick.dist, auswahl, kamera);
  bauten.bild(U.uZeit.value, sim, !laeuft || tempo > 0, blick); bauten.opfer(sim, wesen.orte, wesen.gang); zufall.bild(dt, sim, a, kamera);
  erde.bild(U.uZeit.value, sim, kamera);
  licht(); erde.licht(dt, szene);
  if (laeuft) hoere(dt);
  verschattung.u.uR.value = THREE.MathUtils.clamp(blick.dist * 0.045, 0.35, 3); verschattung.u.uStark.value = blick.dist < 260 ? 1 : 0; film.u.uBlende.value = Math.min(0.2, effekte.blende);
  shader.schau(shader.fertig); if (shader.fertig && !stammbaumVoll) { schein.male(renderer, blick.ort.x, blick.ort.z, blick.ort.fern ? 1e9 : blick.dist); komposition.render(dt); }
  if (laeuft) { charakterDenken(dt); namenZeigen(); gedankenZeigen(dt); weltbild.bild(sim, kamera, dt, flaeche.clientWidth, flaeche.clientHeight, rand()); }
  if (laeuft) {
    stammbaum.bild(haupt, dt);
    if ((uiUhr -= dt) < 0) { uiUhr = regler.eng ? 0.45 : 0.2; oberflaeche(); }
    if ((speicherUhr += dt) > 45) sichern(false, true);
  } else blick.winkelZ += dt * 0.012;
}

// ---------- Oberfläche ----------
const zahl = new Intl.NumberFormat('de-DE'), nmal = (n, e, m) => `${zahl.format(n)} ${n === 1 ? e : m}`;
function jahrText(j) {
  if (sim.jahrNull !== null && j >= sim.jahrNull) return `Im Jahr ${zahl.format(Math.floor(j - sim.jahrNull) + 1)} der Menschheit`;
  return `Nach ${dauerText(j)}`;
}
function dauerText(j) {
  if (j >= 1e9) return `${(j / 1e9).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Mrd. Jahre`;
  if (j >= 1e6) return `${(j / 1e6).toLocaleString('de-DE', { maximumFractionDigits: 0 })} Mio. Jahre`;
  return `${zahl.format(Math.floor(j))} Jahre`;
}
const prozent = (x) => Math.round(x * 100);
for (const z of ZEITALTER) { const li = neuEl('li'); li.title = z; li.setAttribute('aria-label', z); $('#strahl').append(li); }
for (const t of TEMPI) {
  const b = neuEl('button', '', t ? `${t}×` : 'Pause'); b.type = 'button'; b.dataset.t = t; b.onclick = () => setzeTempo(t); $('#tempo').append(b);
}
let vorPause = 1;
// Schafft das Gerät den gewählten Zeitraffer nicht, steht unter der Zahl, wie schnell es wirklich geht. Gemessen über je zwei Sekunden, angezeigt erst beim zweiten Mal
let geschafft = 0, messZeit = 0, knapp = 0;
function tempoMessen(dt) {
  if ((messZeit += dt) < 2) return; const ist = geschafft / TAKT / messZeit; geschafft = messZeit = 0; knapp = ist < tempo * (knapp > 1 ? 0.92 : 0.85) ? knapp + 1 : 0; zeigeTempo(knapp > 1 ? ist : null);
}
function zeigeTempo(ist) {
  for (const b of $('#tempo').children) { const an = ist !== null && +b.dataset.t === tempo, t = `${b.dataset.t}×`, e = an ? `${ist < 3 ? ist.toLocaleString('de-DE', { maximumFractionDigits: 1 }) : Math.round(ist)}×` : ''; if ((b.dataset.ist || '') === e) continue; b.dataset.ist = e; b.replaceChildren(+b.dataset.t ? t : 'Pause'); b.title = an ? `Mehr als etwa ${e} schafft dein Gerät gerade nicht` : ''; if (an) b.append(neuEl('small', '', `schafft ${e}`)); }
}
function setzeTempo(t) { if (!t && tempo) vorPause = tempo; tempo = t; geschafft = messZeit = knapp = 0; zeigeTempo(null); for (const b of $('#tempo').children) b.setAttribute('aria-pressed', +b.dataset.t === t); }
setzeTempo(1);

for (const [art, titel] of [['segen', 'Segen'], ['zorn', 'Naturgewalten'], ['natur', 'Naturschauspiele'], ['wille', 'Göttlicher Wille']]) {
  const h = neuEl('h3', art, titel), k = neuEl('div', `kacheln ${art}`);
  for (const [id, e] of Object.entries(EREIGNISSE)) if ((e.gruppe || e.art) === art) {
    const b = neuEl('button'); b.type = 'button'; b.dataset.e = id; b.title = e.hilfe; b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${SYMBOLE[id]}</svg>`; b.append(neuEl('span', '', e.name));
    b.onclick = () => macht(id); k.append(b);
  }
  $('#maechte').append(h, k);
}
// Auf breiten Bildschirmen zeigt die Leiste immer eine der drei Gruppen, so bleibt jede ohne langes Rollen erreichbar
{ const n = neuEl('nav', 'artwahl'); n.setAttribute('aria-label', 'Art der Ereignisse'); const zeige = (a) => { document.body.dataset.macht = a; [...n.children].forEach((b) => b.setAttribute('aria-pressed', b.dataset.m === a)); }; for (const [a, t] of [['segen', 'Segen'], ['zorn', 'Gewalten'], ['natur', 'Natur'], ['wille', 'Wille']]) { const b = neuEl('button', a, t); b.type = 'button'; b.dataset.m = a; b.onclick = () => zeige(a); n.append(b); } $('#maechte').prepend(n); zeige('segen'); }
// Göttlicher Wille: Taten auf Figuren, Völker und Arten (ui/wille.js)
const wille = new WilleWahl({ sim: () => sim, wesen, blick, kamera, flaeche, effekte, melde: (t) => melde(t), weiter: () => weiterlaufen(), handy: () => handy, schliesse: () => waehleAus(null) }); effekte.gewalten.wille.freierWinkel = (w, d) => freierWinkel(w, d);
function macht(id) {
  const E = EREIGNISSE[id]; oeffneBlatt(null);
  if (EREIGNISSE[id].gruppe === 'wille') { if (zielen) zielAus(); return wille.macht(id); }
  if (zielen === id) return zielAus();
  zielAus();
  if (E.ziel) {
    zielen = id; document.body.classList.add('zielen'); $('#ziel').hidden = false;
    $('#ziel').textContent = id === 'meteor' ? 'Meteorit: Zeig auf eine Stelle, ins Meer oder aus der Ferne auf jeden Ort der Erde.' : id === 'tsunami' ? 'Tsunami: Zeig ins Meer, dorthin, wo die Welle herkommen soll.' : id === 'erdrutsch' ? 'Erdrutsch: Zeig auf einen Hang.' : sim.erde.reiche.length ? `${E.name}: Zeig auf eine Stelle oder aus der Ferne auf ein Land.` : `${E.name}: Zeig auf eine Stelle der Insel.`;
    { const zu = neuEl('button', '', 'Abbrechen'); zu.type = 'button'; zu.onclick = () => zielAus(); $('#ziel').replaceChildren(neuEl('span', '', $('#ziel').textContent), zu); }
    $(`[data-e=${id}]`).setAttribute('aria-pressed', 'true');
    flaeche.focus({ preventScroll: true }); if ((blick.dist > 260 || blick.ort.fern) && !((sim.erde.reiche.length || id === 'meteor') && blick.dist > 1500)) blick.zu(0, 0, 150, 1.8, { neigung: 0.75 });
  } else {
    if (!sim.ereignis(id) && E.schau) melde(sim.chronik.at(-1).text); if (E.gruppe || E.schau || id === 'sonnensturm') { effekte.gewalten.natur.blickfang(id, blick); return weiterlaufen(); }
    if (blick.dist > 900 && id !== 'eiszeit' && id !== 'klimawandel' && id !== 'wandel') blick.zu(0, 0, 150, 2, { neigung: 0.62 });
    weiterlaufen();
  }
}
function zielAus() { wille.aus(); if (!zielen) return; $(`[data-e=${zielen}]`).removeAttribute('aria-pressed'); zielen = null; document.body.classList.remove('zielen'); $('#ziel').hidden = true; }
function weiterlaufen() { if (!tempo) setzeTempo(1); }
let meldUhr; function melde(t) { const m = $('#meldung'); m.textContent = t; m.classList.add('da'); clearTimeout(meldUhr); meldUhr = setTimeout(() => m.classList.remove('da'), 3600); }

flaeche.addEventListener('pointerup', (e) => { if (laeuft && e.button === 0 && blick.bewegt < blick.ruhe) tippe(e); });
function tippe(e) {
  if (handy && !zielen && document.body.dataset.blatt) { oeffneBlatt(null); return; }
  if (wille.klick(e)) return;
  // Aus der Ferne trifft man ganze Länder
  if (blick.dist > 1500) {
    const n = blick.kugel(e.clientX, e.clientY); if (!n) { if (!zielen) zeigeRegion(null); return; }
    if (sim.ort !== null || n.y < 0.9965) { const i = regionBei(n); if (naheInsel(n) < 0.03 && !zielen) { besuche(null); return; } if (zielen === 'meteor' && (i === null || !haupt.erde.regionen[i])) { const w = n.clone().applyMatrix3(ERDMATRIX), f = fernerEinschlag(haupt, [w.x, w.y, w.z], i); zielAus(); weiterlaufen(); effekte.fernschlag(n, 'meteor'); if (f.welle && sim === haupt) haupt.ereignis('tsunami', f.welle.x, f.welle.z); melde(f.text); zeigeRegion(i); return; }
      if (zielen) { if (i === null) return melde('Dort ist nur Wasser. Zeig auf ein Land.'); const id = zielen, ok = haupt.ereignis(id, 0, 0, i), o = orte.get(i), v = o?.voelker[0]; if (ok && o) { const vor = o.erde.regionen[i].ew; o.ereignis(id, v ? v.x + 8 : 0, v ? v.z + 6 : 0); o.erde.regionen[i].ew = vor; } zielAus(); weiterlaufen(); if (!ok) melde(haupt.chronik.at(-1).text); else { effekte.fernschlag(lokal(i), id); zeigeRegion(i); } } else zeigeRegion(i); return; }
  }
  if (zielen) {
    const p = blick.treffer(e.clientX, e.clientY);
    if (!p) return;
    const id = zielen;
    if (id === 'meteor' ? Math.max(Math.abs(p.x), Math.abs(p.z)) > 97 : id !== 'tsunami' && Math.hypot(p.x, p.z) > 92) return melde('Das liegt zu weit draußen. Zeig auf die Insel oder die Küste.');
    const ok = sim.ereignis(id, p.x, p.z); zielAus(); weiterlaufen();
    if (id === 'meteor') { blick.folge = null; blick.zu(p.x * 0.55, p.z * 0.55, 128, 2.2, { neigung: 0.2, winkel: 0.94 }); if (tempo > 3) setzeTempo(1); }
    if (ok && (EREIGNISSE[id].gruppe || EREIGNISSE[id].schau)) effekte.gewalten.natur.blickfang(id, blick); else if (!ok && (EREIGNISSE[id].gruppe || EREIGNISSE[id].schau)) melde(sim.chronik.at(-1).text);
    if (!ok && id === 'erdrutsch') melde('Hier ist es zu flach für einen Erdrutsch. Zeig auf einen Hang.');
    return;
  }
  const wer = wesen.triff(kamera, e.clientX, e.clientY, flaeche.clientWidth, flaeche.clientHeight, e.pointerType === 'touch' ? 40 : 26); if (wer !== null || !hausBei(e.clientX, e.clientY)) waehleAus(wer);
}
// Ohne Maus zielen: Im Blick der Tastatur steht ein Fadenkreuz in der Bildmitte, Enter löst dort aus
flaeche.addEventListener('keydown', (e) => { if (laeuft && (e.key === 'Enter' || e.key === ' ') && document.body.classList.contains('zielen')) { e.preventDefault(); e.stopPropagation(); tippe({ clientX: flaeche.clientWidth / 2, clientY: flaeche.clientHeight / 2, pointerType: 'touch', button: 0 }); } });

// Die Mächte beginnen immer unter der Zeittafel, egal wie viel dort steht
const zeitUnten = () => document.body.style.setProperty('--zeitunten', `${$('#zeit').offsetTop + $('#zeit').offsetHeight + 12}px`); new ResizeObserver(zeitUnten).observe($('#zeit')); addEventListener('resize', zeitUnten);      // auch, wenn nur die Aussparung für die Kamera wandert
let chronikStand = null, gebetStand = '', voelkerStand = '', gebetVor = 0;
function oberflaeche() {
  const z = sim.zeitalter, spitze = sim.voelker.reduce((m, v) => (v.wissen > (m?.wissen ?? -1) ? v : m), null);
  $('#zeitalter').textContent = sim.wesen.length ? sim.zeitalterName : 'Stille'; $('#zeitalter').classList.toggle('lang', sim.zeitalterName.length > 14);
  // Auf der Insel zählt jede Figur, und jede Figur ist ein Mensch oder ein Tier. Die Zahl der übrigen Erde steht für sich
  let menschen = 0; for (const w of sim.wesen) if (w.volk >= 0 && !w.tot) menschen++;
  const tiere = sim.wesen.length - menschen, bewohnt = haupt.erde.reiche.length > 0, hier = sim.ort !== null ? `${nmal(menschen, 'Mensch', 'Menschen')} in ${sim.ortsname}` : menschen ? `${nmal(menschen, 'Mensch', 'Menschen')}, ${nmal(tiere, 'Tier', 'Tiere')}` : nmal(tiere, 'Lebewesen', 'Lebewesen');
  { const h = uhr(sim), u = `${uhrText(sim).slice(0, 4)}0`, t = `Tag ${tag(sim) + 1}, ${TAGESZEIT(h)}`, el = $('#uhr'); if (el.dataset.t !== u + t) { el.dataset.t = u + t; el.children[1].textContent = u; el.children[2].textContent = t; const n = h < 5.6 || h >= 18.4; el.classList.toggle('nacht', n); el.style.setProperty('--h', n ? (h + 12) % 24 : h); } }
  $('#lage').textContent = `${jahrText(sim.jahr)}\n${hier}${sim.enge > 1 ? ' (überfüllt)' : ''}`;
  { const e = $('#figuren'), t = bewohnt ? `Auf der ganzen Erde: ${leute(haupt.einwohner / 1e6)} Menschen` : ''; if (e.textContent !== t) e.textContent = t; $('#lage').title = 'Jede Figur ist genau ein Wesen mit eigenem Namen. Antippen zeigt, wer es ist.'; }
  $('#karte').hidden = !sim.erde.reiche.length; regionMalen(); wille.frisch();
  $('#stammbaumknopf').hidden = haupt.arten.length < 2;
  let voll = 0, text = ''; const geist = haupt.geist;
  if (geist && z >= 13) {
    let m = 0, vs = 0; for (const w of sim.wesen) if (w.volk >= 0) { if (w.linie === 1) m++; else if (w.linie === 2) vs++; } const n = Math.max(1, sim.menschen), q = (x) => `${prozent(x / n)} %`;
    if (z === 13) { const b = Math.max(0, geist.besser); voll = Math.min(1, geist.eM.length / 150, Math.max(0, geist.versteht) / 0.4, b / 4); text = `Die Maschinen lernen: ${prozent(Math.max(0, geist.versteht))} % verstanden (nötig 40), ${b > 4 ? 'klüger als' : b > 1.5 ? 'fast so klug wie' : 'noch nicht klüger als'} Menschen.`; }
    else if (z === 14) { voll = Math.min(1, vs / 8, (m + vs) / n / 0.2); text = `Der Maschinengeist ist erwacht. ${q(m)} leben als Maschinen, ${q(vs)} sind mit ihm verschmolzen.`; }
    else { voll = 1; text = `Menschen ${q(n - m - vs)}, Verschmolzene ${q(vs)}, Maschinen ${q(m)}.`; }
    if (haupt.takt < haupt.netzAusBis) text = 'Sonnensturm: Die Maschinen stehen still. Alle müssen selbst denken.';
  } else if (z >= 5 && spitze) {
    const st = spitze.stufe || 0, von = z === 5 ? 0 : STUFE_AB[st], bis = z === 5 ? 60 : STUFE_AB[st + 1];
    voll = bis ? (spitze.wissen - von) / (bis - von) : 1;
    const t = TECHNIK[spitze.techniken];
    text = sim.vollendet ? `${sim.vollendet.name}: ${sim.vollendet.text}` : t ? `Nächster Schritt der ${spitze.name}: ${t[1]}, ${Math.min(99, prozent((spitze.wissen - (TECHNIK[spitze.techniken - 1]?.[0] || 0)) / (t[0] - (TECHNIK[spitze.techniken - 1]?.[0] || 0))))} %` : 'Alle Techniken sind gefunden.';
  } else { text = `Sauerstoff in der Luft: ${prozent(sim.sauerstoff)} %`; const n = sim.wesen.length || 1; let s = 0; for (let i = z + 1; i < 7; i++) s += sim.formen[i]; voll = Math.min(1, s / n / 0.2); }
  if (sim.erwaermung > 0.05) text += ` · Erwärmung +${(sim.erwaermung * 6).toLocaleString('de-DE', { maximumFractionDigits: 1 })} °C`;
  $('#naechstes').textContent = text;
  [...$('#strahl').children].forEach((li, i) => { li.hidden = i > 13 && !haupt.vollendet; li.style.setProperty('--voll', i < z ? 1 : i === z ? Math.max(0.12, Math.min(1, voll)) : 0); });
  for (const b of document.querySelectorAll('[data-e]')) { const e = sim.effekte.find((o) => o.typ === b.dataset.e); b.style.setProperty('--rest', e ? e.rest / e.dauer : 0); }

  const letzte = sim.ort === null ? sim.chronik.at(-1) : (haupt.chronik.at(-1)?.jahr > (sim.chronik.at(-1)?.jahr ?? 0) ? haupt : sim).chronik.at(-1);
  if (letzte !== chronikStand) {
    chronikStand = letzte;
    $('#chronik ol').replaceChildren(...(sim.ort === null ? sim.chronik.slice(-40) : [...sim.chronik.slice(-26), ...haupt.chronik.filter((c) => c.art === 'zeit' || c.art === 'zorn').slice(-12)].sort((a, b) => a.jahr - b.jahr)).reverse().map((c) => { const li = neuEl('li', c.art); li.append(neuEl('time', '', jahrText(c.jahr)), neuEl('span', '', c.titel ? `${c.titel}: ${c.text}` : c.text)); return li; }));
  }
  const gs = sim.gebete.map((g) => g.id).join();
  if (gs !== gebetStand) {
    gebetStand = gs;
    gebetVor %= sim.gebete.length || 1; $('#gebete').replaceChildren(...[...sim.gebete.slice(gebetVor), ...sim.gebete.slice(0, gebetVor)].map((g) => {
      const d = neuEl('div', 'gebet'), u = neuEl('div'), opfer = g.wunsch === 'opfer', b = neuEl('button', '', opfer ? 'Annehmen' : g.wunsch ? 'Erhören' : g.char ? 'Antworten' : 'Danke annehmen');
      b.title = g.wunsch ? (opfer ? 'Stärkt Glauben und Vertrauen' : g.wunsch === 'frieden' ? 'Stiftet Frieden' : `Löst aus: ${EREIGNISSE[g.wunsch].name}`) : ''; b.onclick = () => { if (g.char && !g.wunsch) { const o = sim.wesen.find((q) => q.id === g.wesen); if (o) { zuPerson(o); sprichAn(o); document.body.classList.add('spricht'); $('#wort').focus(); } } sim.erhoere(g.id); weiterlaufen(); oberflaeche(); };
      const n = neuEl('span', 'knoepfe'); if (opfer) { const a = neuEl('button', 'ab', 'Verschmähen'); a.title = 'Sie erschrecken und bringen bald ein größeres Opfer'; a.onclick = () => { sim.verschmaehen(g.id); weiterlaufen(); oberflaeche(); }; n.append(a); } n.append(b);
      u.append(neuEl('span', '', `${g.name} von den ${g.volkName}`), n); d.append(neuEl('q', '', g.text), u); return d;
    }));
    // Wo nur eine Karte Platz hat (Handy, offener Steckbrief), führt ein Knopf zu den übrigen
    const n = sim.gebete.length - 1; if (n > 0) { const b = neuEl('button', 'mehr', n === 1 ? 'Noch 1 weitere Bitte' : `Noch ${n} weitere Bitten`); b.type = 'button'; b.onclick = () => { gebetVor++; gebetStand = null; oberflaeche(); }; $('#gebete').firstElementChild.append(b); }
  }
  const fern = blick.dist > 1800 && sim.erde.reiche.length > 0; $('#voelker').hidden = (!sim.voelker.length && !fern) || auswahl !== null;
  $('#voelker h3').textContent = `Reiche der Welt (${sim.erde.reiche.length})`; $('#voelker h3').hidden = !fern; $('.reiter').hidden = fern;
  if (fern) return reicheZeigen();
  if (zeigeLeute) return bewohnerZeigen();
  const vs = sim.voelker.map((v) => [v.id, v.name, v.stufe, v.staat, v.pop, prozent(v.glaube), prozent(v.stimmung), prozent(Math.min(1, v.nahrung / vorratGrenze(v))), v.hungersnot, ernaehrungText(v), gottesbild(v), v.andacht > 0, v.gesetze?.length, Object.values(v.krieg).filter(Boolean).length].join()).join('|'); if (voelkerStand === vs && $('#voelker > div').firstChild?.className === 'volk') return steckbrief(); voelkerStand = vs; const fok = [...$('#voelker > div').children].indexOf(document.activeElement);
  $('#voelker > div').replaceChildren(...sim.voelker.map((v) => {
    const b = neuEl('button', 'volk'), kopf = neuEl('span'), i = neuEl('i'); b.type = 'button'; i.style.background = `hsl(${v.farbe * 360} 62% 55%)`;
    kopf.append(i, neuEl('b', '', v.name), neuEl('em', '', STUFEN[v.stufe || 0])); b.append(kopf, neuEl('span', 'ordnung', `${staat(v).name}, ${zahl.format(v.pop)} Menschen`));
    for (const [n, w, f] of [['Glaube', v.glaube, 'var(--gold)'], ['Stimmung', v.stimmung, 'var(--segen)'], ['Vorräte', Math.min(1, v.nahrung / vorratGrenze(v)), '#d9c9a3']]) { const z2 = neuEl('span', 'balken', n), u = neuEl('u'); u.style.setProperty('--w', prozent(w)); u.style.setProperty('--f', f); z2.append(u); b.append(z2); }
    b.append(neuEl('span', v.hungersnot ? 'krieg' : 'ordnung', v.hungersnot ? 'Hungersnot!' : `Essen: ${ernaehrungText(v)}`));
    b.append(neuEl('span', 'bild', `Hält dich für ${gottesbild(v)}${v.andacht > 0 ? ' und betet dich gerade an' : ''}`));
    if (v.gesetze?.length) b.append(neuEl('span', 'ordnung', `Gesetze: ${gesetzText(v)}`));
    const feind = sim.voelker.filter((o) => v.krieg[o.id]).map((o) => o.name); if (feind.length) b.append(neuEl('span', 'krieg', `Im Krieg mit ${feind.join(' und ')}`));
    b.title = `Zu den ${v.name} fliegen`; b.onclick = () => blick.zu(v.x, v.z, 34, 1.8, { neigung: 0.6 }); return b;
  })); if (fok >= 0) $('#voelker > div').children[fok]?.focus({ preventScroll: true });
  steckbrief();
}

// ---------- Charaktere ----------
let zeigeLeute = false;
document.querySelectorAll('.reiter button').forEach((b, i, l) => { b.onclick = () => { zeigeLeute = i === 1; l.forEach((q, k) => q.setAttribute('aria-pressed', k === i)); $('#voelker').scrollTop = 0; oberflaeche(); }; });
// Blätter am unteren Rand (nur Handy)
function oeffneBlatt(b) { const B = document.body; if (b && B.dataset.blatt !== b) B.dataset.blatt = b; else delete B.dataset.blatt; for (const k of document.querySelectorAll('#leiste [data-blatt]')) k.setAttribute('aria-pressed', k.dataset.blatt === B.dataset.blatt); }
$('#leistemenue').onclick = () => $('#menueknopf').click();
document.querySelectorAll('#leiste [data-blatt]').forEach((k) => { k.onclick = () => { const b = k.dataset.blatt; if (auswahl !== null) waehleAus(null); if (region !== null) zeigeRegion(null); zielAus(); oeffneBlatt(b); if (b === 'voelker' || b === 'leute') { zeigeLeute = b === 'leute'; oberflaeche(); } }; });
// Den Blickwinkel suchen, aus dem weder Haus noch Baum die Person verdeckt und die Kamera nicht in einer Wand steckt. Zwischen engen Häusern schaut man steiler von oben
const strahl = new THREE.Raycaster(), augen = new THREE.Vector3();
function freierBlick(w, d) {
  const dinge = [], grund = sim.welt.h(w.x, w.z); for (const o of bauten.plaetze.values()) if (o.b.typ !== 'feld' && o.b.typ !== 'feuer' && Math.hypot(o.x - w.x, o.z - w.z) < d + 6) dinge.push([o.x - w.x, o.z - w.z, (PLATZ[o.b.typ] ?? 1.5) * (o.gr || 1), o.hoehe || 2, 3]);
  for (const l of insel.orte || []) for (const o of l) if (o.s > 0.1 && Math.hypot(o.x - w.x, o.z - w.z) < d + 3) dinge.push([o.x - w.x, o.z - w.z, 1.1, 5, 1.4]);
  const l = [0.4, 0.62, 0.85, 1.1].flatMap((n, i) => sichten(dinge, d, n, blick.winkel, (x, z) => sim.welt.h(w.x + x, w.z + z) - grund).slice(0, 5).map(([s, a, n]) => [s + i * 0.9, a, n])).sort((a, b) => a[0] - b[0]);
  // Geschätzt ist noch nicht gesehen: den Sehstrahl an den echten Häusern prüfen, die beste freie Richtung gewinnt
  for (const [, a, n] of l.slice(0, 14)) { augen.set(-Math.sin(a) * Math.cos(n), Math.sin(n), Math.cos(a) * Math.cos(n)); strahl.set(punkt.set(w.x, Math.max(grund, 0) + 0.55, w.z), augen); strahl.near = 0.3; strahl.far = d + 1; const t = []; bauten.fest.raycast(strahl, t); if (!t.length) return { winkel: a, neigung: n }; }
  return { winkel: l[0][1], neigung: l[0][2] };
}
const freierWinkel = (w, d) => freierBlick(w, d).winkel;
const zuPerson = (w) => { if (w.tot) return; waehleAus(w.id); const d = Math.min(blick.distZ, handy ? 12 : 14); blick.zu(w.x, w.z, d, 1.6, freierBlick(w, d)); blick.folge = w.id; };
// Gottes Blick: Wer aus der Nähe angesehen wird, merkt es und betet
function hinsehen() {
  const o = blick.ort, nah = laeuft && blick.dist < 46 && !o.fern && sim.voelker.length > 0; if (!nah) { sim.auge = null; return; }
  const alt = sim.auge, r = Math.max(3.5, blick.dist * 0.3), x = o.x, z = o.z; sim.auge = { x, z, r, kx: kamera.position.x, kz: kamera.position.z, wer: auswahl, n: alt?.n || 0, beter: alt?.beter || 0, seit: alt && Math.hypot(alt.ax - x, alt.az - z) < r ? alt.seit : sim.takt, ax: alt && Math.hypot(alt.ax - x, alt.az - z) < r ? alt.ax : x, az: alt && Math.hypot(alt.ax - x, alt.az - z) < r ? alt.az : z };
}
// Alle Bewohner mit Suche und Filter, die Berühmten zuerst
const bewohner = new Bewohner((w) => zuPerson(w));
function bewohnerZeigen() { const d = $('#voelker > div'); if (d.firstChild !== bewohner.el) d.replaceChildren(bewohner.el); bewohner.zeige(sim, haupt); steckbrief(); }
// Namensschilder unter den Füßen, damit man sie in der Menge findet
const schilder = new Map();
function namenZeigen() {
  const nah = blick.dist < 95 && !blick.ort.fern, B = flaeche.clientWidth, H = flaeche.clientHeight, da = new Set(), belegt = [], rd = rand();
  if (nah) for (const w of charaktere(sim)) {
    const o = wesen.orte.get(w.id); if (!o || o.innen) continue; punkt.set(o.x, o.y, o.z).project(kamera); const x = (punkt.x + 1) / 2 * B, y = (1 - punkt.y) / 2 * H;
    if (punkt.z > 1 || x < rd.l || x > B - rd.r || y < rd.o || y > H - rd.u || belegt.some(([p, q]) => Math.abs(p - x) < 130 && Math.abs(q - y) < 21)) continue; const halb = 50; if (sperren.some(([l, o, r, u]) => x + halb > l && x - halb < r && y + 24 > o && y < u)) continue; belegt.push([x, y]); da.add(w.id);
    let el = schilder.get(w.id); if (!el) { el = neuEl('button', 'name'); el.type = 'button'; el.onclick = () => { const q = sim.wesen.find((p) => p.id === w.id); if (q && !wille.nimm(q)) zuPerson(q); }; el.append(neuEl('span'), neuEl('em')); $('#namen').append(el); schilder.set(w.id, el); }
    const r = rollenName(w, sim.volk(w.volk)), n = voller(w); if (el.dataset.t !== n + r) { el.dataset.t = n + r; el.firstChild.textContent = n; el.lastChild.textContent = `, ${r}`; }
    el.style.transform = `translate(${x.toFixed(1)}px, ${(y + 5).toFixed(1)}px) translateX(-50%)`;
  }
  for (const [id, el] of schilder) if (!da.has(id)) { el.remove(); schilder.delete(id); }
}
// Mit Sprach-KI denken Charaktere selbst nach: immer nur einer, und nie, während du mit jemandem sprichst
let denkUhr = 4, denkt = null, redeOffen = 0;
async function charakterDenken(dt) {
  if (!ki.modell || !ki.denken || denkt || redeOffen || !tempo || (denkUhr -= dt) > 0) return; denkUhr = 12;
  const l = charaktere(sim).filter((w) => !w.andacht), w = l.find((q) => q.id === auswahl && !(q.char.kiTakt > sim.takt - 600)) || l.sort((a, b) => (a.char.kiTakt || 0) - (b.char.kiTakt || 0))[0]; if (!w) return;
  const welt = sim; denkt = w.id; w.char.wartet = welt.takt + 1800;
  try { const k = await ki.entscheide(welt, w); w.char.kiTakt = welt.takt; if (k && !w.tot) entschliesse(welt, w, k.art, k); } catch (f) { if (f.name !== 'AbortError') denkUhr = 90; } finally { w.char.wartet = 0; denkt = null; }
}

// ---------- Die Welt jenseits der Insel ----------
let region = null; const weltbild = new Weltbild($('#orte'), (i) => zeigeRegion(i));
function zeigeRegion(i) { if (i !== null) waehleAus(null); region = i; $('#region').hidden = i === null; $('#region').replaceChildren(); if (i !== null) { regionMalen(); if (blick.dist > 2400) blick.zu(lokal(i), 0, Math.max(2700, Math.min(blick.dist, 5200)), 1.6); } }
function besuche(i) { zeigeRegion(null); if (i !== null && !orte.has(i)) { if (!haupt.erde.regionen[i]) return melde('Dort lebt noch niemand.'); if (!neuesLand(i)) return melde('Dieses Land ist gerade nicht erreichbar.'); } fliegeNach(i); }
// Mit einem Bogen über die Erde; auf dem höchsten Punkt wechselt der Schauplatz
function fliegeNach(i, dist = null) {
  blick.folge = null; const da = i === sim.ort, o = i === null ? haupt : orte.get(i), v = i === null ? null : o.voelker[0], x = v ? v.x : 4, z = v ? v.z + 4 : 12, d = dist ?? (v ? 46 : 150);
  if (da) return blick.zu(x, z, d, 2.4, { neigung: 0.55 });
  const n = lokal(i), w = blick.fokus.angleTo(n); blick.zu(n, 0, d, 2.6 + w * 1.4, { neigung: 0.5, halb: (f) => { reise(i); if (f === blick.flug) { const r = new THREE.Vector3(x, 0, z); f.nach.set(r.x / 3000, Math.sqrt(1 - (r.x * r.x + r.z * r.z) / 9e6), r.z / 3000).normalize(); } } });
}
function regionMalen() {
  if (region === null) return; const k = regionKarte(sim, region), el = $('#region'), kopf = neuEl('header'), zu = neuEl('button', '', '×'); zu.setAttribute('aria-label', 'Schließen'); zu.onclick = () => zeigeRegion(null);
  const hin = neuEl('button', 'haupt', 'Dorthin reisen'); hin.hidden = !sim.erde.regionen[region]; const wohin = region; hin.onclick = () => besuche(wohin);
  kopf.append(neuEl('h3', '', k.titel), neuEl('span', '', k.unter), zu); el.replaceChildren(kopf, neuEl('p', '', k.text), ...k.zeilen.map(([n, w, f]) => { const z = neuEl('span', 'balken', n), u = neuEl('u'); u.style.setProperty('--w', prozent(w)); u.style.setProperty('--f', f); z.append(u); return z; }), hin);
}
$('#karte').onclick = (e) => { erde.karte = !erde.karte; e.currentTarget.setAttribute('aria-pressed', erde.karte); if (erde.karte && blick.dist < 3000) blick.zu(0, 0, WEIT, 2.6); };

// ---------- Gedankenblasen: was die Figuren in der Nähe gerade wirklich bewegt ----------
const punkt = new THREE.Vector3(), ueberKopf = (id) => { const o = wesen.orte.get(id); if (!o || o.innen) return null; punkt.set(o.x, o.y + 0.95 * THREE.MathUtils.clamp(blick.dist / 55, 1, 2.4), o.z).project(kamera); return punkt.z < 1 ? [(punkt.x + 1) / 2 * flaeche.clientWidth, (1 - punkt.y) / 2 * flaeche.clientHeight] : null; };
const blasen = new Blasen($('#gedanken'), ueberKopf, (w) => (w.betet && chor.blase()) || gedanke(sim, w));
let mengeUhr = -1;
function gedankenZeigen(dt) {
  // Kurz nach einer Tat hört man die Menge: Jubel, Schreie oder Raunen
  if (mengeUhr > 0 && (mengeUhr -= dt) <= 0) { const z = {}; for (const w of sim.wesen) if (w.re && w.volk >= 0 && Math.hypot(w.x - kamera.position.x, w.z - kamera.position.z) < 70) z[w.re.art] = (z[w.re.art] || 0) + 1; const b = Object.entries(z).sort((p, q) => q[1] - p[1])[0]; if (b) ton.menge(b[0] === 'jubel' ? 'jubel' : b[0] === 'flucht' || b[0] === 'furcht' ? 'furcht' : 'raunen', Math.min(1, b[1] / 14) * Math.exp(-U.uKamHoehe.value / 90)); }
  blasen.bild(dt, sim, blick.dist < 46 && !blick.ort.fern, flaeche.clientWidth, flaeche.clientHeight, { ...(handy ? mitBlatt({ l: 116, r: 116, o: Math.max(120, karten(dt) + 62), u: 190 }) : (karten(dt), { l: 380, r: 390, o: 110, u: 170 })), sperren }); if (blasen.tat) { blasen.tat = false; mengeUhr = 0.5; }
}

function reicheZeigen() {
  const R = sim.erde.reiche.map((r) => { const l = sim.erde.regionen.map((d, i) => [d, i]).filter(([d]) => d?.reich === r.id); return { r, l, ew: l.reduce((a, [d]) => a + d.ew, 0) }; }).sort((a, b) => b.ew - a.ew).slice(0, 9);
  $('#voelker > div').replaceChildren(...R.map(({ r, l, ew }) => { const b = neuEl('button', 'volk'), k = neuEl('span'), i = neuEl('i'); b.type = 'button'; i.style.background = `hsl(${r.farbe * 360} 62% 55%)`; k.append(i, neuEl('b', '', r.name), neuEl('em', '', `${l.length} ${l.length === 1 ? 'Land' : 'Länder'}, ${leute(ew)}`)); b.append(k, neuEl('span', 'ordnung', staat(r).name)); const f = sim.erde.reiche.filter((q) => r.krieg[q.id]).map((q) => q.name); if (f.length) b.append(neuEl('span', 'krieg', `Im Krieg mit ${f.join(' und ')}`)); b.onclick = () => zeigeRegion(l.sort((a, c) => c[0].ew - a[0].ew)[0][1]); return b; }));
  steckbrief();
}

// ---------- Ein einzelnes Wesen ----------
function waehleAus(id) { document.body.classList.toggle('einzeln', id !== null); document.body.classList.remove('spricht'); if (id !== null) oeffneBlatt(null); if (id !== null && region !== null) zeigeRegion(null); auswahl = id; blick.folge = id; $('#steckbrief').hidden = id === null; $('#voelker').hidden = id !== null || !sim.voelker.length; $('#chronik').hidden = id !== null; karte.leer(); if (id !== null) steckbrief(); }
const karte = new Steckbrief($('#steckbrief'), { wille: (box, id) => wille.knopf(box, id), zu: (w) => zuPerson(w), weg: () => waehleAus(null), sprich: (id) => { const o = sim.wesen.find((q) => q.id === id); if (o) { sprichAn(o); document.body.classList.add('spricht'); $('#wort').focus(); } }, stamm: (id) => stammbaum.zeige(haupt, id), denkt: (w) => denkt === w.id });
function steckbrief() {
  if (auswahl === null) return; const w = sim.wesen.find((o) => o.id === auswahl);
  if (!w) { if (an?.id === auswahl) sprichAn(null); waehleAus(null); melde('Dieses Wesen lebt nicht mehr.'); return; }
  karte.zeige(sim, haupt, w);
}
// Wer ein Haus antippt, lernt kennen, wer darin wohnt
function hausBei(x, y) {
  const p = blick.dist < 70 && blick.treffer(x, y); if (!p) return false; let best = null, bd = 4; for (const v of sim.voelker) for (const b of v.haeuser) { const d = (b.x - p.x) ** 2 + (b.z - p.z) ** 2; if (d < bd && (b.typ === 'haus' || b.typ === 'kuppel')) { bd = d; best = b; } } if (!best) return false;
  const l = sim.wesen.filter((w) => w.volk >= 0 && (w.drin === best.id || w.haus === best.id)).sort((a, b) => (b.drin === best.id) - (a.drin === best.id)); if (!l.length) return false; waehleAus(l[0].id); if (l.length > 1) melde(`Hier wohnen ${l.slice(0, 5).map((w) => rufname(sim, w)).join(', ')}${l.length > 5 ? ` und ${l.length - 5} weitere` : ''}.`); return true;
}

// ---------- Stammbaum ----------
const stammbaum = new Stammbaum($('#stammbaum'), { hin(a) {
  const los = () => { const l = haupt.wesen.filter((w) => !w.tot && (a.saurier ? w.art === a.saurier : w.sippe === a.id && !w.art)); if (!l.length) return melde('Von dieser Art lebt gerade niemand mehr.'); const w = l[Math.floor(Math.random() * l.length)]; if (sim === haupt) { waehleAus(w.id); blick.zu(w.x, w.z, handy ? 20 : 24, 1.8, { neigung: 0.5 }); blick.folge = w.id; } };
  if (sim === haupt) los(); else { fliegeNach(null); const u = setInterval(() => { if (sim === haupt && !blick.flug) { clearInterval(u); los(); } }, 300); setTimeout(() => clearInterval(u), 12000); }
} });
$('#stammbaumknopf').onclick = () => stammbaum.zeige(haupt);

// ---------- Sprechen ----------
function sprichAn(w) {
  if (!w) document.body.classList.remove('spricht'); an = w; const el = $('#an'); el.hidden = !w; if (!w) return;
  const b = neuEl('button', '', '×'); b.type = 'button'; b.setAttribute('aria-label', 'Wieder zu allen sprechen'); b.onclick = () => sprichAn(null);
  el.replaceChildren(neuEl('span', '', `An ${w.char ? voller(w, 'akk') : w.ich ? rufname(sim, w) : w.name || artName(sim, haupt, w)}`), b);
}
let redeUhr;
function zeigeRede(text, antwort, wer, denkt) {
  const g = neuEl('p', 'gott', text), a = neuEl('p', denkt ? 'denkt' : '', denkt ? `${wer || 'Jemand'} hört dir zu` : antwort); if (wer && !denkt) a.append(neuEl('small', '', wer));
  $('#gespraech').replaceChildren(g, a); $('#gespraech').classList.remove('alt'); clearTimeout(redeUhr);
  if (!denkt) redeUhr = setTimeout(() => { $('#gespraech').classList.add('alt'); }, 9000 + (antwort.length * 45));
}
let redeNr = 0;
$('#wort').addEventListener('focus', () => document.body.classList.add('tippt')); $('#wort').addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== $('#wort')) document.body.classList.remove('tippt'); }, 300));      // erst nach dem Antippen von „Sprechen“, sonst rückt der Knopf unter dem Finger weg
$('#sprechen').addEventListener('submit', async (e) => {
  e.preventDefault();
  const feld = $('#wort'), text = feld.value.trim(); if (!text) { feld.value = ''; return; }
  feld.value = ''; ton.start(); if (handy && innerWidth > innerHeight) feld.blur();      // quer verdeckt die Tastatur sonst die Antwort
  const nr = ++redeNr, welt = sim, o = blick.ort, nah = !o.fern && Math.hypot(o.x, o.z) < 80;
  const r = sim.sprich(text, { x: nah ? o.x : 0, z: nah ? o.z : 0, wesen: an ? an.id : null });
  if (blick.dist > 1500) for (const q of [haupt, ...orte.values()]) if (q !== sim) q.wende({ ...r.deutung }, {});
  if (r.deutung.absicht === 'licht') erde.morgen(); if (EREIGNISSE[r.deutung.ereignis]?.gruppe || EREIGNISSE[r.deutung.ereignis]?.schau) effekte.gewalten.natur.blickfang(r.deutung.ereignis, blick);
  weiterlaufen(); setTimeout(oberflaeche, 50);
  const wer = r.name ? `${r.name} von den ${r.rolle}` : '';
  if (!ki.modell || !r.sprecher) return zeigeRede(text, r.antwort, wer);
  // Das Modell kann Minuten brauchen: nach ein paar Sekunden antwortet schon der feste Satz
  zeigeRede(text, '', r.name || 'Etwas', true);
  const warte = setTimeout(() => { if (nr === redeNr && welt === sim) zeigeRede(text, r.antwort, wer); }, 5000);
  redeOffen++;
  try {
    const k = await ki.frage(sim, r.sprecher, text); clearTimeout(warte);
    if (nr !== redeNr || welt !== sim) return;
    // Was die Stichwortsuche nicht verstanden hat, kann das Sprachmodell noch deuten
    if (r.deutung.absicht === 'rede' && !r.deutung.ereignis && k.absicht !== 'rede') sim.wende({ ...r.deutung, absicht: k.absicht }, { x: o.x, z: o.z });
    zeigeRede(text, k.antwort, wer);
  } catch (f) {
    clearTimeout(warte);
    if (nr !== redeNr || welt !== sim) return;
    zeigeRede(text, r.antwort, wer); melde(`Sprach-KI: ${f.message}. Es antworten die festen Sätze.`);
  } finally { redeOffen--; }
});

// ---------- Menü, Speichern, Tasten ----------
// Die Insel liegt doppelt: im schnellen Speicher (auch beim Schließen) und zusammen mit allen Ländern in der Datenbank
let ortReihe = 0, wirdErsetzt = 0, speicherKlage = false;
// Nur ein Fenster darf speichern, sonst überschreiben sich zwei offene Spiele gegenseitig
let darfSpeichern = true; const sperre = new Promise((ja) => { if (!navigator.locks) return ja(true); navigator.locks.request('eternity-welt', { ifAvailable: true }, (l) => { ja(!!l); return l ? new Promise(() => {}) : undefined; }).catch(() => ja(true)); });
sperre.then((ja) => { darfSpeichern = ja; });
const imSchnellen = (text) => { try { localStorage.setItem(SPEICHER, text); } catch { try { localStorage.removeItem(SPEICHER); } catch { /* gesperrt */ } } };
// Alle Länder zu packen dauert bei einer späten Welt über eine Sekunde, deshalb bekommt das Spiel zwischen zweien Luft. null: Inzwischen gilt eine andere Welt
const luft = () => new Promise((ja) => { setTimeout(ja, 0); });
async function alles() { const welt = haupt, l = [['haupt', haupt.sichern()], ['laender', [...orte.keys()]]]; for (const [i, o] of [...orte]) { await luft(); if (haupt !== welt) return null; l.push([`ort${i}`, o.sichern()]); } return l; }
// nebenbei: alle 45 Sekunden, nur in die Datenbank. localStorage hält das Spiel an und wird erst beim Schließen gebraucht
async function sichern(laut = true, nebenbei = false) {
  speicherUhr = 0; if (!darfSpeichern) { if (laut) melde('Eternity läuft schon in einem anderen Fenster. Gespeichert wird nur dort.'); return; } if (wirdErsetzt) return;
  const text = haupt.sichern(); if (!nebenbei) imSchnellen(text);
  if (laut && netzAn) stelleBereit(false);
  try { if (laut) { const l = await alles(); if (l) { await ersetze(l); melde('Welt gespeichert.'); } } else { await schreib('haupt', text); await schreib('laender', [...orte.keys()]); } speicherKlage = false; }
  catch { if (nebenbei) imSchnellen(text); if (laut || !speicherKlage) melde('Speichern fehlgeschlagen. Sichere die Welt im Menü als Datei.'); speicherKlage = true; }
}
// Was gespeichert war, liegt danach unter „Vorige Welt zurückholen“ im Menü. Ohne Platz dafür geht es trotzdem weiter, gefragt wurde ja
async function legeBeiseite() {
  try { const h = laeuft ? { text: haupt.sichern() } : (await kopien()).find((q) => q.k); if (!h) return; const l = []; if (laeuft) for (const o of [...orte.values()]) { l.push(o.sichern()); await luft(); } else for (const i of (await lies('laender')) || []) { const t = await lies(`ort${i}`); if (t) l.push(t); } await bewahreVorige(JSON.stringify({ eternity: 1, haupt: h.text, orte: l })); } catch { /* kein Platz */ }
}
// Eine andere Welt tritt an die Stelle der bisherigen: alles auf einmal, damit sich nie Länder zweier Welten mischen
async function ersetzeWelt() { if (!darfSpeichern) return; wirdErsetzt++; try { imSchnellen(haupt.sichern()); const l = await alles(); if (l) await ersetze(l); } catch { melde('Speichern fehlgeschlagen. Sichere die Welt im Menü als Datei.'); } finally { wirdErsetzt--; ortStand.clear(); } }
// Nebenbei wird alle 15 Sekunden ein Land gesichert, das besuchte jedes zweite Mal. In Pause und im Hintergrund geschieht nichts, und Unverändertes wird nicht noch einmal geschrieben
const ortStand = new Map(); let ortUhrwerk = 0;
setInterval(() => {
  if (!laeuft || !tempo || document.hidden || !orte.size || !darfSpeichern || wirdErsetzt) return; const l = [...orte.keys()], k = sim !== haupt && ortUhrwerk++ % 2 === 0 ? sim.ort : l[ortReihe++ % l.length], o = orte.get(k); if (!o || ortStand.get(o) === o.takt) return;
  const t = o.takt; schreib(`ort${k}`, o.sichern()).then(() => { if (orte.get(k) === o) ortStand.set(o, t); }).catch(() => {});
}, 15000);
async function kopien() { let a = null, b = null; try { a = localStorage.getItem(SPEICHER); } catch { /* gesperrt */ } try { b = await lies('haupt'); } catch { /* keine Datenbank */ } return reihe([a, b]); }
async function ladeStand() {
  let h = null, text = null; for (const q of await kopien()) { if (!q.k) continue; try { h = Simulation.laden(q.text); text = q.text; break; } catch { /* die nächste Kopie versuchen */ } } if (!h) throw new Error('nicht lesbar');
  await bewahreAlt(text);      // Schlägt die Sicherung fehl, beginnt das Spiel nicht, und nichts wird überschrieben
  const l = []; try { for (const i of (await lies('laender')) || []) { const t = await lies(`ort${i}`); if (t && h.erde.regionen[i] && gehoert(t, h.saat, i)) try { l.push(Simulation.laden(t, h)); } catch { /* dieses Land entsteht neu */ } } } catch { /* ohne Länder weiter */ }
  return [h, l];
}
// Die Welt liegt auf Wunsch auch auf dem Rechner, damit Handy und Rechner dieselbe weiterspielen
let netzAn = false;
async function stelleBereit(laut = true) { try { const a = await fetch('/api/welt', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: datei() }); if (!a.ok) throw new Error((await a.json()).fehler); if (laut) melde('Die Welt liegt jetzt auf dem Rechner.'); } catch (e) { if (laut) melde(`Das hat nicht geklappt: ${e.message}`); } }
async function holeWelt() { const a = await fetch('/api/welt'); if (!a.ok) throw new Error((await a.json()).fehler); await ausDatei(await a.text()); }
async function zeigeNetz() {
  const d = await fetch('/api/netz').then((r) => r.json()).catch(() => ({})); netzAn = d.an !== undefined; const da = !!d.url && malQr($('#qr'), d.url); $('#qr').hidden = !da;
  $('#netzinfo').textContent = da ? `Scanne den Code mit dem Handy im selben WLAN, oder öffne dort: ${d.url}` : d.an ? 'Dieses Gerät spielt über das WLAN mit. Über die Knöpfe wandert die Welt zwischen Handy und Rechner.' : 'Zum Spielen auf dem Handy schließe das Eternity-Fenster und starte „Eternity mit Handy starten“. Hier erscheint dann ein QR-Code.';
}
$('#bereitstellen').onclick = () => stelleBereit(); $('#holen').onclick = async () => { try { await holeWelt(); $('#menue').close(); oberflaeche(); melde('Welt vom Rechner geladen.'); } catch (e) { melde(e.message); $('#menue').close(); } };
$('#vollbild').hidden = !document.documentElement.requestFullscreen; $('#vollbild').onclick = () => { $('#menue').close(); if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => melde('Vollbild geht auf diesem Gerät nicht.')); };
$('#grafik').append(...Object.entries(WAHL).map(([k, n]) => new Option(n, k))); $('#grafik').value = wahl; $('#grafik').onchange = async (e) => { merkeWahl(e.target.value); if (laeuft) await sichern(true); location.reload(); };
const datei = () => JSON.stringify({ eternity: 1, haupt: haupt.sichern(), orte: [...orte.values()].map((o) => o.sichern()) });
async function ausDatei(t) { const d = JSON.parse(t), h = Simulation.laden(d.eternity ? d.haupt : t); await legeBeiseite(); setzeWelt(h, d.eternity ? d.orte.map((o) => Simulation.laden(o, h)) : []); await ersetzeWelt(); }
addEventListener('pagehide', () => { if (!laeuft) return; if (sim !== haupt && darfSpeichern) schreib(`ort${sim.ort}`, sim.sichern()).catch(() => {}); sichern(false); });
async function ladeModelle() {
  const s = $('#modell'), st = $('#kistatus'); st.textContent = 'Suche nach LM Studio …';
  try {
    const l = await ki.modelle(); s.replaceChildren(new Option('Aus', ''), ...l.map((m) => new Option(m.geladen ? `${m.id} (geladen)` : m.id, m.id)));
    if (!l.some((m) => m.id === ki.modell)) ki.waehle(''); s.value = ki.modell;
    st.textContent = l.length ? (ki.modell ? 'Aktiv. Große Modelle brauchen für eine Antwort ein bis zwei Minuten, so lange gilt ein fester Satz.' : 'LM Studio gefunden. Wähle ein Modell aus.') : 'LM Studio läuft, aber es ist kein Modell geladen. Lade dort eines und öffne dieses Menü erneut.';
  } catch (e) { s.replaceChildren(new Option('Aus', '')); st.textContent = `${e.message}. Starte in LM Studio den lokalen Server, wenn du die Sprach-KI nutzen willst.`; }
}
$('#modell').onchange = (e) => { ki.waehle(e.target.value); $('#kistatus').textContent = ki.modell ? 'Aktiv. Große Modelle brauchen für eine Antwort ein bis zwei Minuten, so lange gilt ein fester Satz.' : 'Es antworten die festen Sätze.'; };
$('#denken').checked = ki.denken; $('#denken').onchange = (e) => ki.schalteDenken(e.target.checked);
$('#menueknopf').onclick = () => { const z = haupt.zaehler; $('#weltinfo').textContent = `Startwert ${haupt.saat}. ${orte.size ? `${nmal(orte.size, 'Land', 'Länder')} mit eigenen Orten, insgesamt ${zahl.format([haupt, ...orte.values()].reduce((a, o) => a + o.menschen, 0))} Menschen mit eigenem Gehirn.` : ''} Bisher ${nmal(z.geburten, 'Geburt', 'Geburten')} und ${nmal(z.tode, 'Tod', 'Tode')}. Du hast ${z.worte}-mal gesprochen, ${z.segen}-mal gesegnet, ${z.zorn}-mal gezürnt und ${nmal(z.erhoert, 'Gebet', 'Gebete')} erhört. ${(z.opfer || 0) === 1 ? 'Dir wurde ein Opfer gebracht.' : `Dir wurden ${zahl.format(z.opfer || 0)} Opfer gebracht.`}`; $('#menue').showModal(); ladeModelle(); zeigeNetz(); zeigeAlte(); };
$('#sichern').onclick = () => { sichern(); $('#menue').close(); };
const gibDatei = (text, name) => { const a = neuEl('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
$('#export').onclick = () => gibDatei(datei(), `eternity-${haupt.saat}.json`);
// Welten aus einer älteren Fassung liegen unverändert bereit
async function zeigeAlte() { const l = await alteWelten(); $('#altwelten').replaceChildren(...l.map((n) => { if (n === 'vorige') { const b = neuEl('button', '', 'Vorige Welt zurückholen'); b.type = 'button'; b.onclick = async () => { $('#menue').close(); try { await ausDatei(await alteWelt('vorige')); oberflaeche(); melde('Deine vorige Welt ist wieder da.'); } catch { melde('Die vorige Welt ließ sich nicht laden.'); } }; return b; } const b = neuEl('button', '', `Alte Welt ${n.split('@')[0]} als Datei sichern`); b.type = 'button'; b.onclick = async () => { try { gibDatei(await alteWelt(n), `eternity-alt-${n.replace('@', '-takt-')}.json`); } catch { melde('Die alte Welt ließ sich nicht lesen.'); } }; return b; })); $('#altwelten').hidden = !l.length; }
$('#import').onchange = async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; $('#menue').close(); try { await ausDatei(await f.text()); oberflaeche(); melde('Welt geladen.'); } catch { melde('Diese Datei ist kein Eternity-Spielstand.'); } };
let sicher = false;
$('#neuanfang').onclick = (e) => {
  if (!sicher) { sicher = true; e.target.textContent = 'Wirklich? Das ersetzt diese Welt'; setTimeout(() => { sicher = false; e.target.textContent = 'Neue Welt beginnen'; }, 4000); return; }
  $('#menue').close(); legeBeiseite().then(ersetzeWelt); setzeWelt(new Simulation(Math.floor(Math.random() * 1e9))); setzeTempo(1); oberflaeche(); blick.zu(8, 40, 95, 2.5, { neigung: 0.6 });
};
function zeigeSonne() { $('#sonne').textContent = 'Immer Tag'; $('#sonne').setAttribute('aria-pressed', erde.modus !== 'lauf'); }
$('#sonne').onclick = () => { erde.modus = erde.modus === 'lauf' ? 'tag' : 'lauf'; sim.sonneSteht = erde.modus === 'tag' ? sim.takt : undefined; zeigeSonne(); }; zeigeSonne();
const zeigeTon = () => { $('#tonknopf').textContent = ton.an ? 'Ton an' : 'Ton aus'; }; $('#tonknopf').onclick = () => { ton.schalte(); zeigeTon(); }; zeigeTon();
$('#laut').value = ton.laut * 100; $('#laut').oninput = (e) => { ton.lautstaerke(e.target.value / 100); zeigeTon(); }; $('#laut').onchange = () => ton.glocke();
const chorHaken = $('#chorsprache'), zeigeChor = () => { chorHaken.checked = chor.sprache; chorHaken.disabled = !chor.sprachKI || !chor.stimmen.length; $('#chorinfo').textContent = chor.info(); }; chorHaken.onchange = () => { chor.schalteSprache(chorHaken.checked); zeigeChor(); }; chor.melden = zeigeChor;
const sprichHaken = $('#gespraechsprache'), musikHaken = $('#nahmusik'), zeigeNah = () => { sprichHaken.checked = sprecher.an; sprichHaken.disabled = !chor.sprachKI || !chor.stimmen.length; musikHaken.checked = nahmusik.an; }; sprichHaken.onchange = () => { sprecher.schalte(sprichHaken.checked); zeigeNah(); }; musikHaken.onchange = () => nahmusik.schalte(musikHaken.checked); chor.melden = () => { zeigeChor(); zeigeNah(); }; chor.melden();
addEventListener('pointerdown', () => { if (laeuft) ton.start(); }); listenTasten(document); knopfLos(document); wischSchutz($('#steuer')); wischSchutz(bewohner.wahl); sanftSchalter($('#sanft'), SANFT, matchMedia('(prefers-reduced-motion: reduce)'));
const zufallInfo = new Zufallmeldung($('#zufall'), $('#zufallmelden'), { meldung: zufallMeldung, ort: (z) => zufall.ort(z), blick, vorher: () => { waehleAus(null); zeigeRegion(null); oeffneBlatt(null); }, handy: () => handy, winkel: (p, d, n) => zufall.sicht(p, d, n, blick.winkel) });   // T11 Zufälle
$('#zurinsel').onclick = () => { blick.folge = null; zeigeRegion(null); fliegeNach(null); };
$('#zurerde').onclick = () => { blick.folge = null; blick.zu(0, 0, WEIT, 3); };
addEventListener('keydown', (e) => {
  if (!laeuft || document.querySelector('dialog[open]') || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { if (e.key === 'Escape') e.target.blur?.(); return; }
  if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); setzeTempo(tempo ? 0 : vorPause); }
  else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') { e.preventDefault(); $('#wort').focus(); }
  else if (e.key === 'Escape') { if (zielen || !wille.el.hidden) zielAus(); else waehleAus(null); }
  else if (e.key === 'Home') $('#zurinsel').click();
});

// ---------- Start ----------
const stand = (await kopien())[0]?.text || null;
if (stand) $('#weiter').hidden = false;
zeigeNetz(); fetch('/api/welt?info').then((r) => r.json()).then((d) => { if (!d.saat) return; let l = null; try { l = stand ? JSON.parse(stand) : null; } catch { /* beschädigt */ } if (l && l.saat === d.saat && l.takt >= d.takt) return; $('#vomrechner').hidden = false; }).catch(() => {});
$('#vomrechner').onclick = async () => { try { $('#laden').textContent = 'Die Welt wird vom Rechner geholt …'; await holeWelt(); beginne(); } catch (e) { $('#laden').textContent = e.message; } };
function beginne() {
  laeuft = true; sim.signale.length = 0; document.body.classList.remove('titel'); $('#spiel').inert = false; ton.start(); oberflaeche();
  const v = sim.voelker[0]; blick.winkel = blick.winkelZ = 0.5; blick.zu(v ? v.x : 8, v ? v.z + 6 : 40, v ? 80 : 95, 6.5, { winkel: 0.08, neigung: 0.6 }); flaeche.focus();
}
let neuSicher = !stand;
$('#neu').onclick = async (e) => {
  if (!neuSicher) { neuSicher = true; e.target.textContent = 'Wirklich? Das ersetzt deine bisherige Welt'; setTimeout(() => { if (laeuft) return; neuSicher = false; e.target.textContent = 'Neue Welt erschaffen'; }, 5000); return; }
  if (!(await sperre)) return einFensterReicht(); await legeBeiseite(); beginne(); ersetzeWelt();
};
const einFensterReicht = () => { $('#laden').textContent = 'Eternity läuft schon in einem anderen Fenster oder Tab. Schließe es zuerst und lade diese Seite neu.'; };
$('#weiter').onclick = async () => {
  if (!(await sperre)) return einFensterReicht();
  try { $('#laden').textContent = 'Deine Welt wird geladen …'; const [h, l] = await ladeStand(); setzeWelt(h, l); beginne(); }
  catch (f) {
    // Nichts löschen: Der Stand bleibt liegen und lässt sich als Datei herausholen
    const roh = neuEl('button', '', 'Stand als Datei herausholen'); roh.type = 'button'; roh.onclick = async () => { const orte = []; for (const i of (await lies('laender').catch(() => null)) || []) { const t = await lies(`ort${i}`).catch(() => null); if (t) orte.push(t); } gibDatei(JSON.stringify({ eternity: 1, haupt: (await kopien())[0].text, orte }), 'eternity-rettung.json'); };
    $('#laden').textContent = f.message === 'nicht lesbar' ? 'Der gespeicherte Stand ist beschädigt. ' : `Deine Welt konnte nicht gesichert werden (${f.message}). Es wurde nichts verändert. `; $('#laden').append(roh);
  }
};
setzeWelt(sim);
blick.fokus.set(-0.32, 0.93, -0.12).normalize();
// Alle Shader entstehen im Hintergrund. Bis dahin zeigt die Seite ein Standbild der Erde und bleibt bedienbar
const shader = new Vorwaermer(renderer, szene, kamera, puffer); { const a = verschattung.ao && verschattung; shader.durchgaenge([[a && GUETE.ao && verschattung.ao.material], [a && GUETE.ao && verschattung.weich.material], [verschattung.misch?.material], ...(GUETE.bloom ? [gluehen.materialHighPassFilter, ...gluehen.separableBlurMaterials, gluehen.compositeMaterial, gluehen.blendMaterial].map((m) => [m]) : []), [film.q.material, true]]); }
male(0); warmLauf = laeuft; requestAnimationFrame(bild);
const entsteht = (x) => { $('#vorhang i').style.setProperty('--w', x); $('#vorhang span').textContent = `${laeuft ? 'Deine Welt entsteht' : 'Die Erde entsteht'} … ${Math.round(x * 100)} %`; };
(async () => {
  // Wer schon auf einen Knopf gedrückt hat, bringt neue Häuser und Figuren mit: noch eine Runde
  do { if (laeuft !== warmLauf) { warmLauf = laeuft; male(0); } await shader.alles(entsteht); } while (laeuft !== warmLauf); shader.fertig = true;
  regler.takt = takt.geraet / 1000; zuletzt = performance.now(); male(0); document.body.classList.add('bereit'); setTimeout(() => $('#vorhang').remove(), 1200);
})();

// Danach nebenher, was erst später ins Bild kommt, in der Reihenfolge der Weltgeschichte. So steht das Spiel beim ersten Auftritt nicht still
{ const P = wesen.proben(), natur = effekte.gewalten.natur, probe = (m) => new THREE.Mesh(erde.kugel.geometry, m); natur.waermer = (o, fertig, vollbild) => shader.waerme(o, fertig, vollbild); erde.bereit = (m) => shader.istBereit(m); const meer = probe(erde.fassungen[2]); erde.eilt = () => shader.vor(meer);
  shader.nebenher([...P.zellen, ...P.tiere.slice(0, 6), ...P.menschen, ...bauten.proben(), () => wesen.aufVorrat(), ...P.tiere.slice(6), probe(erde.fassungen[1]), () => schein.probe(renderer, shader), () => zufall.vorrat(), () => effekte.zeichen.vorrat(), () => effekte.proben(), meer, ...effekte.gewalten.vorrat()]); }

// Für Tests und Neugierige in der Konsole
window.eternity = { ki, regler, GUETE, charaktere, zuPerson, get denkt() { return denkt; }, get sim() { return sim; }, get haupt() { return haupt; }, orte, reise, besuche, ladeStand, sichern, blick, erde, effekte, U, renderer, setzeWelt, oberflaeche, Simulation, film(sek) { for (let t = 0; t < sek; t += 1 / 30) male(1 / 30); zuletzt = performance.now(); }, vor(n) { for (let i = 0; i < n; i++) sim.schritt(); sim.signale.length = 0; oberflaeche(); } };
window.eternity.chor = chor; window.eternity.nah = { nahmusik, sprecher, ton, blick, blasen }; Object.assign(window.eternity, { zufall, zufallInfo, wesen, bauten, insel, kamera, szene, male });
Object.assign(window.eternity, { wille, macht, takt, shader, freierWinkel, verschattung });
