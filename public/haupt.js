import * as THREE from 'three';
import { Simulation, ZEITALTER, EREIGNISSE, STUFE_AB, gedanke, staerke, gottesbild, MAROTTEN, marotte, welt, INSEL_VOLL, REGIONEN, STAATEN, staat, wunschStaat, charaktere, rollenName, voller, wesenText, beziehungen, entschliesse, ARTEN } from './sim/simulation.js';
import { gesetzText } from './sim/politik.js';
import { STUFEN, TATEN, TECHNIK } from './sim/volk.js';
import { seelen } from './sim/weltreiche.js';
import { ernaehrungText, vorratGrenze } from './sim/nahrung.js';
import { FORMEN, GEN_NAMEN } from './sim/leben.js';
import { EIN, VERDECKT, AUS, K_EIN, K_VERDECKT, K_AUS } from './sim/gehirn.js';
import { M_EIN, M_VERD, M_AUS } from './sim/nachher.js';
import { U, ursprung, mitte, BREITE, LAENGE } from './welt/gemeinsam.js';
import { lies, schreib, loesche } from './ui/speicher.js';
import { Erde } from './welt/erde.js';
import { Insel } from './welt/insel.js';
import { WesenBild } from './welt/wesen.js';
import { Bauten } from './welt/bauten.js';
import { Effekte } from './welt/effekte.js';
import { Blick, WEIT } from './welt/kamera.js';
import { Ton } from './ui/ton.js';
import { SprachKI } from './ui/sprachki.js';
import { SYMBOLE } from './ui/symbole.js';
import { Stammbaum } from './ui/stammbaum.js';
import { Weltbild, regionBei, regionKarte, leute, lokal, naheInsel } from './ui/weltbild.js';
import { EffectComposer } from './vendor/postprocessing/EffectComposer.js';
import { RenderPass } from './vendor/postprocessing/RenderPass.js';
import { UnrealBloomPass } from './vendor/postprocessing/UnrealBloomPass.js';
import { OutputPass } from './vendor/postprocessing/OutputPass.js';
import { Schatten, Film } from './welt/bildwerk.js';
import { GUETE, Regler, WAHL, wahl, merkeWahl, touch } from './welt/guete.js';
import { malQr } from './ui/qr.js';
import { ladeFotos } from './welt/foto.js';

const $ = (s) => document.querySelector(s), neuEl = (t, k, text) => { const e = document.createElement(t); if (k) e.className = k; if (text !== undefined) e.textContent = text; return e; };
// Schmale oder flache Bildschirme bekommen das Handy-Layout
const schmal = matchMedia('(max-width: 820px), (max-height: 520px)'); let handy = schmal.matches;
const layout = () => { handy = schmal.matches; document.body.classList.toggle('handy', handy); }; layout(); schmal.addEventListener('change', layout);
// Wie viel Rand die Bedienung gerade verdeckt: links, rechts, oben, unten
const rand = () => (handy ? { l: 46, r: 46, o: 100, u: 170 } : { l: 350, r: 345, o: 60, u: 110 });
const SPEICHER = 'eternity-welt', TAKT = 10, TEMPI = [0, 1, 3, 10, 30];

// ---------- 3D ----------
const flaeche = $('#flaeche');
const renderer = new THREE.WebGLRenderer({ canvas: flaeche, antialias: true, powerPreference: 'high-performance' });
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

const puffer = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: GUETE.msaa, depthTexture: new THREE.DepthTexture(16, 16, THREE.UnsignedIntType) });
const komposition = new EffectComposer(renderer, puffer), gluehen = new UnrealBloomPass(new THREE.Vector2(16, 16), 0.26, 0.6, 1.25), verschattung = new Schatten(kamera, GUETE.ao), film = new Film();
komposition.addPass(new RenderPass(szene, kamera)); komposition.addPass(verschattung); if (GUETE.bloom) komposition.addPass(gluehen); komposition.addPass(new OutputPass()); komposition.addPass(film);

const ton = new Ton(), ki = new SprachKI();
// sim: der Schauplatz, den man gerade sieht. haupt: die Insel mit der Weltgeschichte. orte: alle bewohnten Länder
let sim = new Simulation(Math.floor(Math.random() * 1e9)), haupt = sim, laeuft = false, tempo = 1, rest = 0, auswahl = null, zielen = null, an = null;
const erde = new Erde(szene, renderer, () => { $('#laden').textContent = ''; });
const insel = new Insel(szene), wesen = new WesenBild(szene), bauten = new Bauten(szene), effekte = new Effekte(szene, sim, ton), blick = new Blick(kamera, flaeche, sim.welt);
let bauVersion = -1, bauUhr = 0, pflanzUhr = 0; const versatz = { x: 0, y: 0 };

const orte = new Map();
function landeinstellung(s) { U.uLandOrt.value = s.ort === null ? 0 : 1; U.uWueste.value = s.welt.land?.wueste || 0; U.uGruen.value = s.welt.land?.gruen ?? 1; }
// Den Schauplatz wechseln: Aus der Höhe wird der Ursprung der Szene verlegt, dann übernimmt die Simulation des Landes
function reise(i) {
  const ziel = i === null ? haupt : orte.get(i); if (!ziel || ziel === sim) return !!ziel;
  blick.umsetzen(() => { const b = i === null ? BREITE : REGIONEN[i].breite, l = i === null ? LAENGE : REGIONEN[i].laenge; erde.lauf += l - mitte.laenge; ursprung(b, l); });
  sim.signale.length = 0; sim.auge = null; sim = ziel; for (const w of sim.wesen) { w.px = w.x; w.pz = w.z; } effekte.setze(sim); landeinstellung(sim); blick.welt = sim.welt; insel.baue(sim); insel.nahrung(); bauVersion = -1; rest = 0; waehleAus(null); sprichAn(null); zielAus(); chronikStand = null; gebetStand = ''; $('#gespraech').replaceChildren(); oberflaeche(); return true;
}
// Jedes besiedelte Land bekommt seinen Ort. Neue entstehen nacheinander, damit nichts ruckelt.
let ortUhr = 0;
function orteAnlegen(dt) {
  if ((ortUhr -= dt) > 0) return; ortUhr = 0.35;
  for (let i = 0; i < REGIONEN.length; i++) if (haupt.erde.regionen[i] && !orte.has(i)) { orte.set(i, new Simulation((haupt.saat * 31 + i * 977) % 1e9, i, haupt)); return; }
}
// Die übrigen Länder leben im Hintergrund weiter, reihum und mit fester Rechenzeit je Bild
let reihum = 0;
function hintergrund() {
  const alle = [...orte.values()].filter((o) => o !== sim); if (!alle.length) return; const ende = performance.now() + (handy ? 4 : 2.5);
  do { const o = alle[reihum++ % alle.length]; o.schritt(); o.signale.length = 0; } while (performance.now() < ende);
}
// Wer aus dem All auf ein Land zufliegt, landet dort von selbst
function ankunft() {
  if (blick.flug || blick.dist > 2300) return; const n = blick.fokus, hier = sim.ort === null ? naheInsel(n) < 0.12 : lokal(sim.ort).angleTo(n) < 0.12; if (hier) return;
  if (naheInsel(n) < 0.16) { reise(null); return; } const i = regionBei(n); if (i !== null && orte.has(i) && i !== sim.ort) { const d = blick.distZ; if (reise(i)) blick.zu(0, 0, Math.min(d, 900), 1.2); }
}
function setzeWelt(s, neueOrte = null) {
  if (s.ort === null) { haupt = s; stammbaum.wahl = null; stammbaum.sim = s; orte.clear(); if (neueOrte) for (const o of neueOrte) orte.set(o.ort, o); if (mitte.breite !== BREITE || mitte.laenge !== LAENGE) blick.umsetzen(() => { erde.lauf += LAENGE - mitte.laenge; ursprung(BREITE, LAENGE); }); }
  sim = s; landeinstellung(s); effekte.setze(s); blick.welt = s.welt; insel.baue(s); insel.nahrung(); bauVersion = -1; rest = 0; waehleAus(null); sprichAn(null); zielAus(); chronikStand = null; gebetStand = ''; if (region !== null) zeigeRegion(null); ki.verlauf = []; $('#gespraech').replaceChildren();
}

function groesse() { const b = innerWidth, h = innerHeight; renderer.setSize(b, h, false); komposition.setPixelRatio(renderer.getPixelRatio()); komposition.setSize(b, h); kamera.aspect = b / h; kamera.fov = b < h ? 62 : 42; kamera.updateProjectionMatrix(); }
addEventListener('resize', groesse); groesse();

const warm = new THREE.Color(0xff9a55), weiss = new THREE.Color(0xfff3e0), mond = new THREE.Color(0x7f9fd8);
function licht() {
  const s = U.uSonne.value, staub = 1 - 0.93 * U.uDunkel.value, hoch = s.y, tag = THREE.MathUtils.smoothstep(hoch, -0.06, 0.25), trueb = 1 - 0.6 * U.uNass.value - 0.35 * U.uLava.value;
  if (hoch > -0.05) { sonne.position.copy(s).setY(Math.max(s.y, 0.07)).normalize().multiplyScalar(170); sonne.color.copy(warm).lerp(weiss, THREE.MathUtils.smoothstep(hoch, 0.02, 0.4)); sonne.intensity = 5.2 * tag * trueb * staub; }
  else { sonne.position.set(-60, 130, 70); sonne.color.copy(mond); sonne.intensity = 0.85 * staub * THREE.MathUtils.smoothstep(-hoch, 0.05, 0.2); }
  // Dunst wie auf der Erdkugel, damit Nahes und Fernes zusammenpassen
  { const h = U.uKamHoehe.value, t = THREE.MathUtils.smoothstep(hoch, -0.14, 0.22), w = THREE.MathUtils.smoothstep(hoch, 0.02, 0.4), f = szene.fog.color; f.setRGB(0.92 + (0.34 - 0.92) * w, 0.40 + (0.54 - 0.40) * w, 0.17 + (0.80 - 0.17) * w).multiplyScalar(t).addScalar(0.012); f.lerp(new THREE.Color(0.13, 0.06, 0.028).multiplyScalar(0.25 + 0.75 * t), U.uDunkel.value * 0.95); szene.fog.density = h < 2600 ? 0.0015 * Math.exp(-h / 840) : 0; }
  const fin = effekte.gewalten.finster; renderer.toneMappingExposure = 1.55 * (1 - 0.35 * fin * tag); sonne.intensity *= 1 - 0.85 * fin;
  szene.environmentIntensity = 1.0; himmelslicht.intensity = 0.34 * (1 - tag) + 0.06 + Math.min(0.8, effekte.blitzLicht * 0.7) + U.uDunkel.value * 0.18;
  // Schattenkarte folgt dem Blick: nah dran scharf, von oben die ganze Insel
  const o = blick.ort, weit = THREE.MathUtils.clamp(blick.dist * 1.05, 13, 80), k = weit >= 79 ? 0 : 1, sk = sonne.shadow.camera, raster = weit * 2 / GUETE.schatten, mx = Math.round(o.x * k / raster / 16) * raster * 16, mz = Math.round(o.z * k / raster / 16) * raster * 16;
  if (Math.abs(sk.right - weit) > weit * 0.04) { sk.left = sk.bottom = -weit; sk.right = sk.top = weit; sk.updateProjectionMatrix(); sonne.shadow.normalBias = 0.02 + weit * 0.0012; }
  const y = k && Math.hypot(mx, mz) < 95 ? Math.max(0, sim.welt.h(mx, mz)) : 0; sonne.target.position.set(mx, y, mz); sonne.position.add(sonne.target.position);
}

// ---------- Was man hier gerade hört ----------
let hoerUhr = 0; const hoer = { kueste: 60, wald: 0, dorf: 0, leute: 0, feuer: 0, bau: 0, stufe: 0, tiere: 0 };
function hoere(dt) {
  if ((hoerUhr -= dt) < 0) {
    hoerUhr = 0.4; const o = blick.ort, w = sim.welt, r = 12 + blick.dist * 0.35; let k = 60; for (let a = 0; a < 6.28; a += 0.5) for (let d = 0; d < 48; d += 4) if (w.h(o.x + Math.cos(a) * d, o.z + Math.sin(a) * d) < 0.2) { k = Math.min(k, d); break; }
    const nah = (q) => Math.hypot(q.x - o.x, q.z - o.z) < r; let gr = 0, n = 0; for (let a = 0; a < 6.28; a += 0.7) { gr += w.essen(o.x + Math.cos(a) * r * 0.5, o.z + Math.sin(a) * r * 0.5) * (w.h(o.x + Math.cos(a) * r * 0.5, o.z + Math.sin(a) * r * 0.5) > 1 ? 1 : 0); n++; }
    const h = sim.voelker.flatMap((v) => v.haeuser.filter(nah).map((b) => ({ b, v }))); Object.assign(hoer, { kueste: k, wald: Math.min(1, gr / n * 1.3), dorf: Math.min(1, h.length / 12), leute: Math.min(1, sim.wesen.filter((q) => q.volk >= 0 && nah(q)).length / 22), feuer: h.some(({ b }) => b.typ === 'feuer') ? 1 : 0, bau: h.some(({ b }) => b.bau < 1) ? 1 : 0, stufe: h.reduce((m, { v }) => Math.max(m, v.stufe || 0), 0), tiere: sim.wesen.filter((q) => q.form === 4 && q.volk < 0 && nah(q)).length });
  }
  ton.umgebung(tempo ? dt : 0, { ...hoer, hoehe: U.uKamHoehe.value, nass: U.uNass.value, eis: U.uEis.value, nacht: U.uNacht.value, lava: U.uLava.value, beben: Math.min(1, effekte.beben), brand: U.uBrand.value.w, dunkel: U.uDunkel.value, leben: sim.zeitalter });
}

// ---------- Schleife ----------
let zuletzt = performance.now(), uiUhr = 0, speicherUhr = 0;
function bild(jetzt) {
  requestAnimationFrame(bild);
  const dt = Math.min(0.1, Math.max(0, (jetzt - zuletzt) / 1000)); zuletzt = jetzt;
  const t0 = performance.now(); male(dt); regler.miss(dt, (performance.now() - t0) / 1000);
}
function male(dt) {
  U.uZeit.value += dt;
  if (laeuft && tempo) {
    rest += dt * TAKT * tempo;
    const ende = performance.now() + 14;
    while (rest >= 1) { sim.schritt(); if (sim !== haupt) { haupt.schritt(); haupt.signale.length = 0; } rest--; if (performance.now() > ende) { rest = Math.min(rest, 0.99); break; } }
  }
  if (laeuft) { orteAnlegen(dt); if (tempo) hintergrund(); ankunft(); }
  const a = Math.min(1, rest); hinsehen();
  effekte.laeuft = laeuft && tempo > 0;
  effekte.anteil = laeuft && tempo ? a : 0;
  for (const s of sim.signale.splice(0)) if (laeuft) effekte.signal(s);
  if (effekte.verwuesten) { insel.verwueste(effekte.verwuesten.x, effekte.verwuesten.z, 19, 50); effekte.verwuesten = null; }

  if ((sim.welt.version || 0) !== insel.version) insel.baue(sim);
  if ((pflanzUhr -= dt) < 0) { pflanzUhr = 0.35; insel.kamera.copy(kamera.position); insel.ziel.set(blick.ort.x, blick.hoch || 0, blick.ort.z); insel.nahrung(); insel.pflanzen(false); }
  if (sim.gebaeudeVersion !== bauVersion || (bauUhr -= dt) < 0) { bauUhr = 0.5; bauVersion = sim.gebaeudeVersion; bauten.aktualisiere(sim); effekte.rauchQuellen = bauten.rauch; effekte.rampen = bauten.rampen; }

  erde.sonne(dt); U.uNacht.value = Math.max(U.uNacht.value, effekte.gewalten.finster * 0.85);      // Bei der Finsternis gehen die Lichter an
  // Verdeckt ein Blatt einen Teil des Bildes, rückt die Mitte in den freien Teil
  { const B = flaeche.clientWidth, H = flaeche.clientHeight, zu = handy && (document.body.dataset.blatt || auswahl !== null || region !== null), quer = B > H; const g = Math.min(1, dt * 6); versatz.x += ((zu && quer ? 0.24 : 0) - versatz.x) * g; versatz.y += ((zu && !quer ? 0.23 : 0) - versatz.y) * g; if (versatz.x > 0.002 || versatz.y > 0.002) kamera.setViewOffset(B, H, versatz.x * B, versatz.y * H, B, H); else if (kamera.view?.enabled) kamera.clearViewOffset(); }
  blick.bild(dt, effekte.beben, wesen.orte);
  insel.wiese(blick.ort.x, blick.ort.z, blick.ort.fern ? 1e9 : blick.dist);
  effekte.bild(dt, kamera, erde, renderer.domElement.height);
  wesen.bild(sim, a, U.uZeit.value, blick.dist, auswahl);
  bauten.bild(U.uZeit.value, sim); bauten.opfer(sim, wesen.orte, wesen.gang);
  erde.bild(U.uZeit.value, sim, kamera);
  licht(); erde.licht(dt, szene);
  if (laeuft) hoere(dt);
  verschattung.u.uR.value = THREE.MathUtils.clamp(blick.dist * 0.045, 0.35, 3); verschattung.u.uStark.value = blick.dist < 260 ? 1 : 0; film.u.uBlende.value = Math.min(0.85, effekte.blende);
  komposition.render(dt);
  if (laeuft) { charakterDenken(dt); namenZeigen(); gedankenZeigen(dt); weltbild.bild(sim, kamera, dt, flaeche.clientWidth, flaeche.clientHeight, rand()); }
  if (laeuft) {
    stammbaum.bild(haupt, dt);
    if ((uiUhr -= dt) < 0) { uiUhr = 0.2; oberflaeche(); }
    if ((speicherUhr += dt) > 45) sichern(false);
  } else blick.winkelZ += dt * 0.012;
}

// ---------- Oberfläche ----------
const zahl = new Intl.NumberFormat('de-DE');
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
function setzeTempo(t) { if (!t && tempo) vorPause = tempo; tempo = t; for (const b of $('#tempo').children) b.setAttribute('aria-pressed', +b.dataset.t === t); }
setzeTempo(1);

for (const [art, titel] of [['segen', 'Segen'], ['zorn', 'Naturgewalten']]) {
  const h = neuEl('h3', art, titel), k = neuEl('div', `kacheln ${art}`);
  for (const [id, e] of Object.entries(EREIGNISSE)) if (e.art === art) {
    const b = neuEl('button'); b.type = 'button'; b.dataset.e = id; b.title = e.hilfe; b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${SYMBOLE[id]}</svg>`; b.append(neuEl('span', '', e.name));
    b.onclick = () => macht(id); k.append(b);
  }
  $('#maechte').append(h, k);
}
function macht(id) {
  const E = EREIGNISSE[id]; oeffneBlatt(null);
  if (zielen === id) return zielAus();
  zielAus();
  if (E.ziel) {
    zielen = id; document.body.classList.add('zielen'); $('#ziel').hidden = false;
    $('#ziel').textContent = id === 'tsunami' ? 'Tsunami: Zeig ins Meer, dorthin, wo die Welle herkommen soll.' : id === 'erdrutsch' ? 'Erdrutsch: Zeig auf einen Hang.' : sim.erde.reiche.length ? `${E.name}: Zeig auf eine Stelle oder aus der Ferne auf ein Land.` : `${E.name}: Zeig auf eine Stelle der Insel.`;
    $(`[data-e=${id}]`).setAttribute('aria-pressed', 'true');
    if ((blick.dist > 260 || blick.ort.fern) && !(sim.erde.reiche.length && blick.dist > 1500)) blick.zu(0, 0, 150, 1.8, { neigung: 0.75 });
  } else {
    sim.ereignis(id);
    if (blick.dist > 900 && id !== 'eiszeit' && id !== 'klimawandel' && id !== 'wandel') blick.zu(0, 0, 150, 2, { neigung: 0.62 });
    weiterlaufen();
  }
}
function zielAus() { if (!zielen) return; $(`[data-e=${zielen}]`).removeAttribute('aria-pressed'); zielen = null; document.body.classList.remove('zielen'); $('#ziel').hidden = true; }
function weiterlaufen() { if (!tempo) setzeTempo(1); }
let meldUhr; function melde(t) { const m = $('#meldung'); m.textContent = t; m.classList.add('da'); clearTimeout(meldUhr); meldUhr = setTimeout(() => m.classList.remove('da'), 3600); }

flaeche.addEventListener('pointerup', (e) => {
  if (!laeuft || e.button !== 0 || blick.bewegt >= blick.ruhe) return;
  if (handy && !zielen && document.body.dataset.blatt) { oeffneBlatt(null); return; }
  // Aus der Ferne trifft man ganze Länder
  if (blick.dist > 1500) {
    const n = blick.kugel(e.clientX, e.clientY); if (!n) { if (!zielen) zeigeRegion(null); return; }
    if (sim.ort !== null || n.y < 0.9965) { const i = regionBei(n); if (naheInsel(n) < 0.03 && !zielen) { besuche(null); return; } if (zielen) { if (i === null) return melde('Dort ist nur Wasser. Zeig auf ein Land.'); const id = zielen, ok = haupt.ereignis(id, 0, 0, i), o = orte.get(i), v = o?.voelker[0]; if (ok && o) { const vor = o.erde.regionen[i].ew; o.ereignis(id, v ? v.x + 8 : 0, v ? v.z + 6 : 0); o.erde.regionen[i].ew = vor; } zielAus(); weiterlaufen(); if (!ok) melde(haupt.chronik.at(-1).text); else { effekte.fernschlag(lokal(i), id); zeigeRegion(i); } } else zeigeRegion(i); return; }
  }
  if (zielen) {
    const p = blick.treffer(e.clientX, e.clientY);
    if (!p) return;
    const id = zielen;
    if (id !== 'tsunami' && Math.hypot(p.x, p.z) > 92) return melde('Das liegt zu weit draußen. Zeig auf die Insel oder die Küste.');
    const ok = sim.ereignis(id, p.x, p.z); zielAus(); weiterlaufen();
    if (id === 'meteor') { blick.folge = null; blick.zu(p.x * 0.55, p.z * 0.55, 128, 2.2, { neigung: 0.2, winkel: 0.94 }); if (tempo > 3) setzeTempo(1); }
    if (!ok && id === 'erdrutsch') melde('Hier ist es zu flach für einen Erdrutsch. Zeig auf einen Hang.');
    return;
  }
  waehleAus(wesen.triff(kamera, e.clientX, e.clientY, flaeche.clientWidth, flaeche.clientHeight, e.pointerType === 'touch' ? 40 : 26));
});

// Die Mächte beginnen immer unter der Zeittafel, egal wie viel dort steht
new ResizeObserver(() => document.body.style.setProperty('--zeitunten', `${$('#zeit').offsetTop + $('#zeit').offsetHeight + 12}px`)).observe($('#zeit'));
let chronikStand = null, gebetStand = '';
function oberflaeche() {
  const z = sim.zeitalter, spitze = sim.voelker.reduce((m, v) => (v.wissen > (m?.wissen ?? -1) ? v : m), null);
  $('#zeitalter').textContent = sim.wesen.length ? sim.zeitalterName : 'Stille'; $('#zeitalter').classList.toggle('lang', sim.zeitalterName.length > 14);
  const tiere = sim.wesen.length - sim.menschen;
  const bewohnt = haupt.erde.reiche.length > 0, ortText = sim.ort !== null ? `${sim.ortsname}: ${leute(sim.inselbewohner / 1e6)} Menschen, ${leute(haupt.einwohner / 1e6)} weltweit` : bewohnt ? `${leute(haupt.einwohner / 1e6)} Menschen, ${leute(haupt.inselbewohner / 1e6)} auf der Insel` : sim.menschen >= 5 ? `${zahl.format(sim.einwohner)} Menschen` : `${tiere} Lebewesen`;
  $('#lage').textContent = `${jahrText(sim.jahr)}\n${ortText}${sim.enge > 1 ? ' (überfüllt)' : ''}`;
  { const je = sim.menschen >= 5 ? sim.inselbewohner / Math.max(1, wesen.gezeigt || sim.menschen) : 1; $('#lage').title = je < 1.3 ? 'Jede Figur ist ein Mensch.' : `Eine Figur steht für rund ${zahl.format(je < 20 ? Math.round(je) : Math.round(je / 10) * 10)} Menschen.`; $('#figuren').textContent = sim.menschen >= 5 ? (je < 1.3 ? 'Jede Figur ist ein Mensch' : `${zahl.format(wesen.gezeigt)} Figuren hier, jede steht für rund ${zahl.format(je < 20 ? Math.round(je) : Math.round(je / 10) * 10)} Menschen`) : ''; }
  $('#karte').hidden = !sim.erde.reiche.length; regionMalen();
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
    $('#gebete').replaceChildren(...sim.gebete.map((g) => {
      const d = neuEl('div', 'gebet'), u = neuEl('div'), opfer = g.wunsch === 'opfer', b = neuEl('button', '', opfer ? 'Annehmen' : g.wunsch ? 'Erhören' : g.char ? 'Antworten' : 'Danke annehmen');
      b.title = g.wunsch ? (opfer ? 'Stärkt Glauben und Vertrauen' : g.wunsch === 'frieden' ? 'Stiftet Frieden' : `Löst aus: ${EREIGNISSE[g.wunsch].name}`) : ''; b.onclick = () => { if (g.char && !g.wunsch) { const o = sim.wesen.find((q) => q.id === g.wesen); if (o) { zuPerson(o); sprichAn(o); document.body.classList.add('spricht'); $('#wort').focus(); } } sim.erhoere(g.id); weiterlaufen(); oberflaeche(); };
      const n = neuEl('span', 'knoepfe'); if (opfer) { const a = neuEl('button', 'ab', 'Verschmähen'); a.title = 'Sie erschrecken und bringen bald ein größeres Opfer'; a.onclick = () => { sim.verschmaehen(g.id); weiterlaufen(); oberflaeche(); }; n.append(a); } n.append(b);
      u.append(neuEl('span', '', `${g.name} von den ${g.volkName}`), n); d.append(neuEl('q', '', g.text), u); return d;
    }));
  }
  const fern = blick.dist > 1800 && sim.erde.reiche.length > 0; $('#voelker').hidden = (!sim.voelker.length && !fern) || auswahl !== null;
  $('#voelker h3').textContent = `Reiche der Welt (${sim.erde.reiche.length})`; $('#voelker h3').hidden = !fern; $('.reiter').hidden = fern;
  if (fern) return reicheZeigen();
  if (zeigeLeute) return charaktereZeigen();
  $('#voelker > div').replaceChildren(...sim.voelker.map((v) => {
    const b = neuEl('button', 'volk'), kopf = neuEl('span'), i = neuEl('i'); b.type = 'button'; i.style.background = `hsl(${v.farbe * 360} 62% 55%)`;
    kopf.append(i, neuEl('b', '', v.name), neuEl('em', '', STUFEN[v.stufe || 0])); b.append(kopf, neuEl('span', 'ordnung', `${staat(v).name}, ${leute((sim.ort === null ? seelen(v) : sim.inselbewohner * v.pop / Math.max(1, sim.menschen)) / 1e6)} Menschen`));
    for (const [n, w, f] of [['Glaube', v.glaube, 'var(--gold)'], ['Stimmung', v.stimmung, 'var(--segen)'], ['Vorräte', Math.min(1, v.nahrung / vorratGrenze(v)), '#d9c9a3']]) { const z2 = neuEl('span', 'balken', n), u = neuEl('u'); u.style.setProperty('--w', prozent(w)); u.style.setProperty('--f', f); z2.append(u); b.append(z2); }
    b.append(neuEl('span', v.hungersnot ? 'krieg' : 'ordnung', v.hungersnot ? 'Hungersnot!' : `Essen: ${ernaehrungText(v)}`));
    b.append(neuEl('span', 'bild', `Hält dich für ${gottesbild(v)}${v.andacht > 0 ? ' und betet dich gerade an' : ''}`));
    if (v.gesetze?.length) b.append(neuEl('span', 'ordnung', `Gesetze: ${gesetzText(v)}`));
    const feind = sim.voelker.filter((o) => v.krieg[o.id]).map((o) => o.name); if (feind.length) b.append(neuEl('span', 'krieg', `Im Krieg mit ${feind.join(' und ')}`));
    b.title = `Zu den ${v.name} fliegen`; b.onclick = () => blick.zu(v.x, v.z, 34, 1.8, { neigung: 0.6 }); return b;
  }));
  steckbrief();
}

// ---------- Charaktere ----------
let zeigeLeute = false;
document.querySelectorAll('.reiter button').forEach((b, i, l) => { b.onclick = () => { zeigeLeute = i === 1; l.forEach((q, k) => q.setAttribute('aria-pressed', k === i)); $('#voelker').scrollTop = 0; oberflaeche(); }; });
// Blätter am unteren Rand (nur Handy)
function oeffneBlatt(b) { const B = document.body; if (b && B.dataset.blatt !== b) B.dataset.blatt = b; else delete B.dataset.blatt; for (const k of document.querySelectorAll('#leiste button')) k.setAttribute('aria-pressed', k.dataset.blatt === B.dataset.blatt); }
document.querySelectorAll('#leiste button').forEach((k) => { k.onclick = () => { const b = k.dataset.blatt; if (auswahl !== null) waehleAus(null); if (region !== null) zeigeRegion(null); zielAus(); oeffneBlatt(b); if (b === 'voelker' || b === 'leute') { zeigeLeute = b === 'leute'; oberflaeche(); } }; });
// Den Blickwinkel suchen, aus dem weder Haus noch Baum die Person verdeckt
function freierWinkel(w, d) {
  const haeuser = sim.voelker.flatMap((v) => v.haeuser).filter((b) => b.typ !== 'feld' && b.typ !== 'feuer' && Math.hypot(b.x - w.x, b.z - w.z) < d + 4); let best = blick.winkel, bw = 1e9; const e = 1e-3;
  for (let i = 0; i < 16; i++) {
    const winkel = blick.winkel + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.39, alt = blick.winkel, f = blick.fokus.clone(); blick.winkel = winkel; blick.fokus.set(w.x / 3000, 1, w.z / 3000).normalize(); const v = blick.rahmen().vor; blick.winkel = alt; blick.fokus.copy(f);
    let s = i * 0.12; const l = Math.hypot(v.x, v.z) || e; for (const b of haeuser) { const bx = b.x - w.x, bz = b.z - w.z, t = -(bx * v.x + bz * v.z) / l, q = Math.abs(bx * v.z - bz * v.x) / l; if (t > 0.2 && t < d && q < 1.9) s += 3 / (1 + t * 0.25); } if (sim.welt.h(w.x - v.x / l * d * 0.8, w.z - v.z / l * d * 0.8) > sim.welt.h(w.x, w.z) + d * 0.35) s += 2; if (s < bw) { bw = s; best = winkel; }
  }
  return best;
}
const zuPerson = (w) => { waehleAus(w.id); const d = Math.min(blick.distZ, handy ? 12 : 14); blick.zu(w.x, w.z, d, 1.6, { neigung: 0.4, winkel: freierWinkel(w, d) }); blick.folge = w.id; };
// Gottes Blick: Wer aus der Nähe angesehen wird, merkt es und betet
function hinsehen() {
  const o = blick.ort, nah = laeuft && blick.dist < 46 && !o.fern && sim.voelker.length > 0; if (!nah) { sim.auge = null; return; }
  const alt = sim.auge, r = Math.max(3.5, blick.dist * 0.3), x = o.x, z = o.z; sim.auge = { x, z, r, kx: kamera.position.x, kz: kamera.position.z, wer: auswahl, n: alt?.n || 0, beter: alt?.beter || 0, seit: alt && Math.hypot(alt.ax - x, alt.az - z) < r ? alt.seit : sim.takt, ax: alt && Math.hypot(alt.ax - x, alt.az - z) < r ? alt.ax : x, az: alt && Math.hypot(alt.ax - x, alt.az - z) < r ? alt.az : z };
}
function charaktereZeigen() {
  const l = charaktere(sim).sort((a, b) => a.volk - b.volk || (b.char.rolle === 'fuehrung') - (a.char.rolle === 'fuehrung') || a.id - b.id), el = $('#voelker > div');
  el.replaceChildren(...(l.length ? l.map((w) => { const v = sim.volk(w.volk), b = neuEl('button', 'person'), k = neuEl('span'), i = neuEl('i'); b.type = 'button'; i.style.background = `hsl(${v.farbe * 360} 62% 55%)`; k.append(i, neuEl('b', '', voller(w)), neuEl('em', '', rollenName(w, v))); b.append(k, neuEl('small', '', w.char.ziel ? `${w.char.ziel.text} (${prozent(w.char.ziel.stand)} %)` : 'sucht noch ein Ziel')); b.title = `${wesenText(w.char)}. Klicken zum Kennenlernen`; b.onclick = () => zuPerson(w); return b; }) : [neuEl('p', '', 'Noch ragt niemand heraus. Charaktere treten hervor, sobald ein Volk groß genug ist.')]));
  steckbrief();
}
// Namensschilder unter den Füßen, damit man sie in der Menge findet
const schilder = new Map();
function namenZeigen() {
  const nah = blick.dist < 95 && !blick.ort.fern, B = flaeche.clientWidth, H = flaeche.clientHeight, da = new Set(), belegt = [], rd = rand();
  if (nah) for (const w of charaktere(sim)) {
    const o = wesen.orte.get(w.id); if (!o) continue; punkt.set(o.x, o.y, o.z).project(kamera); const x = (punkt.x + 1) / 2 * B, y = (1 - punkt.y) / 2 * H;
    if (punkt.z > 1 || x < rd.l || x > B - rd.r || y < rd.o || y > H - rd.u || belegt.some(([p, q]) => Math.abs(p - x) < 130 && Math.abs(q - y) < 21)) continue; belegt.push([x, y]); da.add(w.id);
    let el = schilder.get(w.id); if (!el) { el = neuEl('button', 'name'); el.type = 'button'; el.onclick = () => { const q = sim.wesen.find((p) => p.id === w.id); if (q) zuPerson(q); }; el.append(neuEl('span'), neuEl('em')); $('#namen').append(el); schilder.set(w.id, el); }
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
function besuche(i) { zeigeRegion(null); if (i !== null && !orte.has(i)) { if (!haupt.erde.regionen[i]) return melde('Dort lebt noch niemand.'); orte.set(i, new Simulation((haupt.saat * 31 + i * 977) % 1e9, i, haupt)); } fliegeNach(i); }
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
const blasen = Array.from({ length: 5 }, () => { const el = neuEl('div', 'gedanke'); $('#gedanken').append(el); return { el, id: null, rest: 0 }; }), punkt = new THREE.Vector3();
let blasenUhr = 0;
// Auf eine Tat Gottes hin melden sich sofort die, die es miterleben
function blasenLeeren() { for (const b of blasen) b.rest = 0; blasenUhr = 0; }
let mengeUhr = -1;
function gedankenZeigen(dt) {
  // Kurz nach einer Tat hört man die Menge: Jubel, Schreie oder Raunen
  if (mengeUhr > 0 && (mengeUhr -= dt) <= 0) { const z = {}; for (const w of sim.wesen) if (w.re && w.volk >= 0 && Math.hypot(w.x - kamera.position.x, w.z - kamera.position.z) < 70) z[w.re.art] = (z[w.re.art] || 0) + 1; const b = Object.entries(z).sort((p, q) => q[1] - p[1])[0]; if (b) ton.menge(b[0] === 'jubel' ? 'jubel' : b[0] === 'flucht' || b[0] === 'furcht' ? 'furcht' : 'raunen', Math.min(1, b[1] / 14) * Math.exp(-U.uKamHoehe.value / 90)); }
  const nah = blick.dist < 46 && !blick.ort.fern, B = flaeche.clientWidth, H = flaeche.clientHeight, rd = handy ? { l: 116, r: 116, o: 120, u: 190 } : { l: 380, r: 390, o: 110, u: 170 };
  const ort = (id) => { const o = wesen.orte.get(id); if (!o) return null; punkt.set(o.x, o.y + 0.95 * THREE.MathUtils.clamp(blick.dist / 55, 1, 2.4), o.z).project(kamera); return punkt.z < 1 ? [(punkt.x + 1) / 2 * B, (1 - punkt.y) / 2 * H] : null; };
  blasenUhr -= dt;
  if (sim.stimme !== blasen.stimme || sim.effekte.length > (blasen.zahl || 0)) { if (sim.stimme || sim.effekte.length) { blasenLeeren(); mengeUhr = 0.5; } blasen.stimme = sim.stimme; } blasen.zahl = sim.effekte.length;
  for (const b of blasen) {
    b.rest -= dt;
    let p = nah && b.id !== null && b.rest > 0 ? ort(b.id) : null;
    if (p && (p[0] < rd.l - 10 || p[0] > B - rd.r + 40 || p[1] < rd.o - 40 || p[1] > H - rd.u + 40 || blasen.some((o) => o !== b && o.rest > b.rest && Math.abs(o.x - p[0]) < 170 && Math.abs(o.y - p[1]) < 40))) p = null;   // beim Laufen nicht überdecken
    if (!p && nah && blasenUhr < 0) {
      // jemanden suchen, der im Bild ist und keinem anderen Gedanken im Weg steht
      const laut = sim.wesen.filter((q) => (q.re && sim.takt >= q.re.ab && q.re.text) || (q.sagt && q.sagt.bis > sim.takt));
      for (let i = 0; i < 16 && !p; i++) {
        const w = laut.length && i < 12 ? laut[Math.floor(Math.random() * laut.length)] : sim.wesen[Math.floor(Math.random() * sim.wesen.length)];
        if (!w || w.volk < 0 || blasen.some((q) => q.rest > 0 && q.id === w.id)) continue;
        const q = ort(w.id), text = gedanke(sim, w);
        if (!q || !text || blasen.some((o) => o.rest > 0 && o.el.textContent === text) || q[0] < rd.l || q[0] > B - rd.r || q[1] < rd.o || q[1] > H - rd.u || blasen.some((o) => o.rest > 0 && o !== b && Math.abs(o.x - q[0]) < 210 && Math.abs(o.y - q[1]) < 62)) continue;
        b.id = w.id; b.rest = 3.6 + Math.random() * 1.6; b.el.textContent = text; b.el.classList.toggle('rede', text[0] === '„'); p = q; blasenUhr = w.re ? 0.16 : 0.55;
      }
    }
    b.el.classList.toggle('da', !!p && b.rest > 0.35);
    if (p) { b.x = p[0]; b.y = p[1]; b.el.style.transform = `translate(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px) translate(-50%, -100%)`; } else b.rest = Math.min(b.rest, 0);
  }
}

function reicheZeigen() {
  const R = sim.erde.reiche.map((r) => { const l = sim.erde.regionen.map((d, i) => [d, i]).filter(([d]) => d?.reich === r.id); return { r, l, ew: l.reduce((a, [d]) => a + d.ew, 0) }; }).sort((a, b) => b.ew - a.ew).slice(0, 9);
  $('#voelker > div').replaceChildren(...R.map(({ r, l, ew }) => { const b = neuEl('button', 'volk'), k = neuEl('span'), i = neuEl('i'); b.type = 'button'; i.style.background = `hsl(${r.farbe * 360} 62% 55%)`; k.append(i, neuEl('b', '', r.name), neuEl('em', '', `${l.length} ${l.length === 1 ? 'Land' : 'Länder'}, ${leute(ew)}`)); b.append(k, neuEl('span', 'ordnung', staat(r).name)); const f = sim.erde.reiche.filter((q) => r.krieg[q.id]).map((q) => q.name); if (f.length) b.append(neuEl('span', 'krieg', `Im Krieg mit ${f.join(' und ')}`)); b.onclick = () => zeigeRegion(l.sort((a, c) => c[0].ew - a[0].ew)[0][1]); return b; }));
  steckbrief();
}

// ---------- Ein einzelnes Wesen ----------
function waehleAus(id) { document.body.classList.toggle('einzeln', id !== null); document.body.classList.remove('spricht'); if (id !== null) oeffneBlatt(null); if (id !== null && region !== null) zeigeRegion(null); auswahl = id; blick.folge = id; $('#steckbrief').hidden = id === null; $('#voelker').hidden = id !== null || !sim.voelker.length; $('#chronik').hidden = id !== null; $('#steckbrief').replaceChildren(); if (id !== null) steckbrief(); }
function steckbrief() {
  if (auswahl === null) return;
  const w = sim.wesen.find((o) => o.id === auswahl), el = $('#steckbrief');
  if (!w) { if (an?.id === auswahl) sprichAn(null); waehleAus(null); melde('Dieses Wesen lebt nicht mehr.'); return; }
  const v = w.volk >= 0 ? sim.volk(w.volk) : null, sippe = haupt.arten.find((a) => a.id === w.sippe), art = w.linie === 1 ? 'Maschinenkörper' : v ? `${v.wissen < 60 ? 'Urmensch' : w.linie === 2 ? 'Mit dem Geist verschmolzen' : 'Mensch'}${sippe && haupt.menschenArt.length > 1 ? ` (${sippe.name})` : ''}` : w.art ? ARTEN[w.art].name : FORMEN[Math.min(w.form, 5)], geist = haupt.geist;
  const bauart = `${w.id}|${!!v}|${!!geist}|${w.linie === 1}`; if (el.dataset.bauart !== bauart) { el.dataset.bauart = bauart; el.replaceChildren(); }
  if (!el.firstChild) {
    const kopf = neuEl('header'), zu = neuEl('button', '', '×'); zu.setAttribute('aria-label', 'Schließen'); zu.onclick = () => waehleAus(null); kopf.append(neuEl('h3'), neuEl('span'), zu);
    const c = neuEl('canvas'); c.width = 560; c.height = 268; c.setAttribute('aria-label', 'Gehirn des Wesens');
    const gene = neuEl('div', 'gene'); (v ? ['Nahrung finden', 'Bauen', 'Forschen', 'Beten', 'Gemeinschaft', 'Kämpfen', 'Eigener Glaube', 'Angst', 'Flieht selbst', ...(geist ? ['Maschinenrat'] : [])] : [...GEN_NAMEN, 'Weidekost', 'Schmuck', 'Flieht selbst']).forEach((n) => { const z = neuEl('span', 'balken', n); z.append(neuEl('u')); gene.append(z); });
    const b = neuEl('button', '', 'Nur zu diesem Wesen sprechen'); b.onclick = () => { const o = sim.wesen.find((q) => q.id === auswahl); if (o) { sprichAn(o); document.body.classList.add('spricht'); $('#wort').focus(); } };
    const stammId = () => (w.art ? haupt.arten.findLast((a) => a.saurier === w.art)?.id : sippe?.id), st = neuEl('button', 'stamm', 'Im Stammbaum zeigen'); st.type = 'button'; st.hidden = stammId() === undefined || sim.ort !== null || w.linie === 1; st.onclick = () => stammbaum.zeige(haupt, stammId());
    el.append(kopf, neuEl('p'), st, neuEl('p', 'denkt-er'), neuEl('div', 'char'), c, neuEl('p', 'netz'), gene, neuEl('div', 'erinnerung'), b);
  }
  el.querySelector('h3').textContent = w.char ? voller(w) : w.name || (!w.art && sippe?.name) || art; el.querySelector('header span').textContent = v ? (w.char ? `${rollenName(w, v)} der ${v.name}` : `von den ${v.name}`) : ''; charakterblatt(el.querySelector('.char'), w, v);
  if (w.linie === 1) el.querySelector('.gene').classList.add('maschine');
  const eigen = w.linie === 1 ? ' Wird nicht hungrig und nicht krank. Im Sonnensturm steht er still.' : v ? ` Marotte: ${MAROTTEN[marotte(w)]}.${(v.stufe || 0) > 0 && w.koennen ? ` Wünscht sich: ${STAATEN[wunschStaat(w, v)]?.name}.` : ''}` : '';
  const beruf = v && w.koennen[staerke(w)] > 0.3 ? ` Kann am besten: ${TATEN[staerke(w)]}.` : '';
  el.querySelector('p').textContent = `${art}${w.linie === 1 ? '' : `, Generation ${w.gen}`}.${beruf}${eigen} ${w.krank ? 'Krank. ' : ''}${w.segen > 0 ? 'Gesegnet. ' : ''}${v ? '' : `Energie ${prozent(Math.min(1, w.e / (0.9 + w.gene[0] * 1.6 + w.gene[5] * 0.6)))} %.`}`;
  el.querySelector('.netz').textContent = w.linie === 1 ? 'Maschinengeist: ein Gehirn für alle Körper. Es lernt aus jeder Tat auf der Insel.' : v ? 'Kultur-Netz: lernt im Leben durch Erfolg, Geschichten und Nachahmung.' : w.gene[0] < 0.23 ? 'Instinkt-Netz: lernt nur durch Auslese.' : 'Instinkt-Netz: lernt durch Auslese, Spielen und Abschauen.';
  const werte = v ? [...w.koennen, w.glaube, w.angst, 1 - w.refl, w.bund ?? 0] : [...w.gene.slice(0, 8), w.gene[9], w.gene[10], 1 - w.refl];
  el.querySelectorAll('.gene u').forEach((u, i) => u.style.setProperty('--w', prozent(Math.min(1, werte[i]))));
  el.querySelector('.denkt-er').textContent = v ? gedanke(sim, w) || '…' : '';
  const er = el.querySelector('.erinnerung'), stand = v ? w.erinnerung.map((e) => e.text).join() : '';
  if (er.dataset.stand !== stand) { er.dataset.stand = stand; er.replaceChildren(...(v && w.erinnerung.length ? [neuEl('b', '', 'Erinnert sich'), ...w.erinnerung.slice(0, 3).map((e) => neuEl('p', '', e.von ? `${e.text} (erzählt von ${e.von})` : e.text))] : [])); }
  const masch = w.linie === 1 && geist;
  malNetz(el.querySelector('canvas'), masch ? geist.w : v ? w.kultur : w.hirn, masch ? [M_EIN, M_VERD, M_AUS] : v ? [K_EIN, K_VERDECKT, K_AUS] : [EIN, VERDECKT, AUS], v ? TATEN.map((t) => t.split(' ')[0]) : ['Drehen', 'Schub', 'Angriff', 'Gedächtnis', 'Gedächtnis', 'Gedächtnis', 'Gedächtnis', ''], v ? w.p : null, masch ? 5 : 1);
}
function charakterblatt(el, w, v) {
  const c = v && w.char; if (!c) { if (el.firstChild) el.replaceChildren(); el.dataset.stand = ''; return; }
  const b = beziehungen(sim, w), stand = [w.id, Math.round((c.hunger || 0) * 20), c.ziel?.text, prozent(c.ziel?.stand || 0), c.tagebuch.length, c.tagebuch.at(-1)?.text, denkt === w.id, b.map((q) => q.id + q.art).join()].join('|'); if (el.dataset.stand === stand) return; el.dataset.stand = stand;
  const teile = [neuEl('p', '', `Wesen: ${wesenText(c)}.${c.erbeVon ? ` Nachfolge von ${c.erbeVon}.` : ''}`)];
  if (c.ziel) { const z = neuEl('span', 'balken', 'Fortschritt'), u = neuEl('u'); u.style.setProperty('--w', prozent(c.ziel.stand)); u.style.setProperty('--f', 'var(--gold)'); z.append(u); teile.push(neuEl('b', '', `Ziel: ${c.ziel.text}`), z); }
  { const z = neuEl('span', 'balken', 'Hunger'), u = neuEl('u'); u.style.setProperty('--w', prozent(c.hunger || 0)); u.style.setProperty('--f', 'var(--zorn)'); z.append(u); teile.push(z); if (c.hunger > 0.5) teile.push(neuEl('p', 'krieg', 'Der Hunger bestimmt gerade jede Entscheidung.')); }
  if (b.length) { const d = neuEl('div', 'bez'); d.append(...b.map((q) => { const k = neuEl('button', q.gut ? 'gut' : 'schlecht', `${q.name}: ${q.art}`); k.type = 'button'; k.onclick = () => { const o = sim.wesen.find((p) => p.id === q.id); if (o) zuPerson(o); }; return k; })); teile.push(neuEl('b', '', 'Beziehungen'), d); }
  if (c.tagebuch.length) { const t = neuEl('div', 'tagebuch'); t.append(...c.tagebuch.slice(-4).reverse().map((e) => neuEl('p', '', e.text))); teile.push(neuEl('b', '', denkt === w.id ? 'Tagebuch (denkt gerade nach)' : 'Tagebuch'), t); }
  el.replaceChildren(...teile);
}
function malNetz(c, w, [e, h, a], namen, p, mal = 1) {
  const k = c.getContext('2d'), B = c.width, H = c.height; k.clearRect(0, 0, B, H);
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
  el.replaceChildren(neuEl('span', '', `An ${w.char ? voller(w) : w.name || (w.art ? ARTEN[w.art].name : FORMEN[Math.min(w.form, 5)])}`), b);
}
let redeUhr;
function zeigeRede(text, antwort, wer, denkt) {
  const g = neuEl('p', 'gott', text), a = neuEl('p', denkt ? 'denkt' : '', denkt ? `${wer || 'Jemand'} hört dir zu` : antwort); if (wer && !denkt) a.append(neuEl('small', '', wer));
  $('#gespraech').replaceChildren(g, a); $('#gespraech').classList.remove('alt'); clearTimeout(redeUhr);
  if (!denkt) redeUhr = setTimeout(() => { $('#gespraech').classList.add('alt'); }, 9000 + (antwort.length * 45));
}
let redeNr = 0;
$('#sprechen').addEventListener('submit', async (e) => {
  e.preventDefault();
  const feld = $('#wort'), text = feld.value.trim(); if (!text) return;
  feld.value = ''; ton.start();
  const nr = ++redeNr, welt = sim, o = blick.ort, nah = !o.fern && Math.hypot(o.x, o.z) < 80;
  const r = sim.sprich(text, { x: nah ? o.x : 0, z: nah ? o.z : 0, wesen: an ? an.id : null });
  if (blick.dist > 1500) for (const q of [haupt, ...orte.values()]) if (q !== sim) q.wende({ ...r.deutung }, {});
  if (r.deutung.absicht === 'licht') erde.morgen();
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
let ortReihe = 0;
async function sichern(laut = true) {
  speicherUhr = 0; const text = haupt.sichern();
  try { localStorage.setItem(SPEICHER, text); } catch { try { localStorage.removeItem(SPEICHER); } catch { /* gesperrt */ } }
  if (laut && netzAn) stelleBereit(false);
  try { await schreib('haupt', text); await schreib('laender', [...orte.keys()]); if (laut) { for (const [i, o] of orte) await schreib(`ort${i}`, o.sichern()); melde('Welt gespeichert.'); } } catch { if (laut) melde('Speichern fehlgeschlagen. Sichere die Welt als Datei.'); }
}
// Nebenbei wird alle paar Sekunden ein Land gesichert
setInterval(() => { if (!laeuft || !orte.size) return; const k = [...orte.keys()][ortReihe++ % orte.size]; schreib(`ort${k}`, orte.get(k).sichern()).catch(() => {}); }, 4000);
async function ladeStand() {
  const a = localStorage.getItem(SPEICHER); let b = null; try { b = await lies('haupt'); } catch { /* keine Datenbank */ } const text = a && b ? (JSON.parse(a).takt >= JSON.parse(b).takt ? a : b) : a || b; if (!text) return null;
  const h = Simulation.laden(text), l = []; try { for (const i of (await lies('laender')) || []) { const t = await lies(`ort${i}`); if (t && h.erde.regionen[i]) try { l.push(Simulation.laden(t, h)); } catch { /* dieses Land entsteht neu */ } } } catch { /* ohne Länder weiter */ }
  return [h, l];
}
// Die Welt liegt auf Wunsch auch auf dem Rechner, damit Handy und Rechner dieselbe weiterspielen
let netzAn = false;
async function stelleBereit(laut = true) { try { const a = await fetch('/api/welt', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: datei() }); if (!a.ok) throw new Error((await a.json()).fehler); if (laut) melde('Die Welt liegt jetzt auf dem Rechner.'); } catch (e) { if (laut) melde(`Das hat nicht geklappt: ${e.message}`); } }
async function holeWelt() { const a = await fetch('/api/welt'); if (!a.ok) throw new Error((await a.json()).fehler); ausDatei(await a.text()); }
async function zeigeNetz() {
  const d = await fetch('/api/netz').then((r) => r.json()).catch(() => ({})); netzAn = d.an !== undefined; const da = !!d.url && malQr($('#qr'), d.url); $('#qr').hidden = !da;
  $('#netzinfo').textContent = da ? `Scanne den Code mit dem Handy im selben WLAN, oder öffne dort: ${d.url}` : d.an ? 'Dieses Gerät spielt über das WLAN mit. Über die Knöpfe wandert die Welt zwischen Handy und Rechner.' : 'Zum Spielen auf dem Handy schließe das Eternity-Fenster und starte „Eternity mit Handy starten“. Hier erscheint dann ein QR-Code.';
}
$('#bereitstellen').onclick = () => stelleBereit(); $('#holen').onclick = async () => { try { await holeWelt(); $('#menue').close(); oberflaeche(); melde('Welt vom Rechner geladen.'); } catch (e) { melde(e.message); $('#menue').close(); } };
$('#vollbild').hidden = !document.documentElement.requestFullscreen; $('#vollbild').onclick = () => { $('#menue').close(); if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => melde('Vollbild geht auf diesem Gerät nicht.')); };
$('#grafik').append(...Object.entries(WAHL).map(([k, n]) => new Option(n, k))); $('#grafik').value = wahl; $('#grafik').onchange = async (e) => { merkeWahl(e.target.value); if (laeuft) await sichern(true); location.reload(); };
const datei = () => JSON.stringify({ eternity: 1, haupt: haupt.sichern(), orte: [...orte.values()].map((o) => o.sichern()) });
function ausDatei(t) { const d = JSON.parse(t); if (!d.eternity) return setzeWelt(Simulation.laden(t)); const h = Simulation.laden(d.haupt); setzeWelt(h, d.orte.map((o) => Simulation.laden(o, h))); }
addEventListener('pagehide', () => { if (laeuft) sichern(false); });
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
$('#menueknopf').onclick = () => { const z = haupt.zaehler; $('#weltinfo').textContent = `Startwert ${haupt.saat}. ${orte.size ? `${orte.size} Länder mit eigenen Orten, insgesamt ${zahl.format([haupt, ...orte.values()].reduce((a, o) => a + o.menschen, 0))} Menschen mit eigenem Gehirn.` : ''} Bisher ${zahl.format(z.geburten)} Geburten und ${zahl.format(z.tode)} Tode. Du hast ${z.worte}-mal gesprochen, ${z.segen}-mal gesegnet, ${z.zorn}-mal gezürnt und ${z.erhoert} Gebete erhört. Dir wurden ${z.opfer || 0} Opfer gebracht.`; $('#menue').showModal(); ladeModelle(); zeigeNetz(); };
$('#sichern').onclick = () => { sichern(); $('#menue').close(); };
$('#export').onclick = () => { const a = neuEl('a'); a.href = URL.createObjectURL(new Blob([datei()], { type: 'application/json' })); a.download = `eternity-${haupt.saat}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
$('#import').onchange = async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; $('#menue').close(); try { ausDatei(await f.text()); oberflaeche(); melde('Welt geladen.'); } catch { melde('Diese Datei ist kein Eternity-Spielstand.'); } };
let sicher = false;
$('#neuanfang').onclick = (e) => {
  if (!sicher) { sicher = true; e.target.textContent = 'Wirklich? Diese Welt geht verloren'; setTimeout(() => { sicher = false; e.target.textContent = 'Neue Welt beginnen'; }, 4000); return; }
  $('#menue').close(); loesche().catch(() => {}); setzeWelt(new Simulation(Math.floor(Math.random() * 1e9))); setzeTempo(1); oberflaeche(); blick.zu(8, 40, 95, 2.5, { neigung: 0.6 });
};
function zeigeSonne() { $('#sonne').textContent = erde.modus === 'lauf' ? 'Tag und Nacht' : 'Immer Tag'; }
$('#sonne').onclick = () => { erde.modus = erde.modus === 'lauf' ? 'tag' : 'lauf'; zeigeSonne(); }; zeigeSonne();
const zeigeTon = () => { $('#tonknopf').textContent = ton.an ? 'Ton an' : 'Ton aus'; }; $('#tonknopf').onclick = () => { ton.schalte(); zeigeTon(); }; zeigeTon();
$('#laut').value = ton.laut * 100; $('#laut').oninput = (e) => { ton.lautstaerke(e.target.value / 100); zeigeTon(); }; $('#laut').onchange = () => ton.glocke();
addEventListener('pointerdown', () => { if (laeuft) ton.start(); });
$('#zurinsel').onclick = () => { blick.folge = null; zeigeRegion(null); fliegeNach(null); };
$('#zurerde').onclick = () => { blick.folge = null; blick.zu(0, 0, WEIT, 3); };
addEventListener('keydown', (e) => {
  if (!laeuft || document.querySelector('dialog[open]') || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { if (e.key === 'Escape') e.target.blur?.(); return; }
  if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); setzeTempo(tempo ? 0 : vorPause); }
  else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') { e.preventDefault(); $('#wort').focus(); }
  else if (e.key === 'Escape') { if (zielen) zielAus(); else waehleAus(null); }
  else if (e.key === 'Home') $('#zurinsel').click();
});

// ---------- Start ----------
const stand = localStorage.getItem(SPEICHER) || (await lies('haupt').catch(() => null));
if (stand) $('#weiter').hidden = false;
zeigeNetz(); fetch('/api/welt?info').then((r) => r.json()).then((d) => { if (!d.saat) return; const l = stand ? JSON.parse(stand) : null; if (l && l.saat === d.saat && l.takt >= d.takt) return; $('#vomrechner').hidden = false; }).catch(() => {});
$('#vomrechner').onclick = async () => { try { $('#laden').textContent = 'Die Welt wird vom Rechner geholt …'; await holeWelt(); beginne(); } catch (e) { $('#laden').textContent = e.message; } };
function beginne() {
  laeuft = true; sim.signale.length = 0; document.body.classList.remove('titel'); $('#spiel').inert = false; ton.start(); oberflaeche();
  const v = sim.voelker[0]; blick.winkel = blick.winkelZ = 0.5; blick.zu(v ? v.x : 8, v ? v.z + 6 : 40, v ? 80 : 95, 6.5, { winkel: 0.08, neigung: 0.6 }); flaeche.focus();
}
$('#neu').onclick = () => { loesche().catch(() => {}); beginne(); };
$('#weiter').onclick = async () => { try { $('#laden').textContent = 'Deine Welt wird geladen …'; const [h, l] = await ladeStand(); setzeWelt(h, l); beginne(); } catch { melde('Der gespeicherte Stand ist beschädigt.'); $('#laden').textContent = 'Der gespeicherte Stand ist beschädigt. Du kannst eine neue Welt erschaffen.'; $('#weiter').hidden = true; } };
setzeWelt(sim);
blick.fokus.set(-0.32, 0.93, -0.12).normalize();
requestAnimationFrame(bild);

// Für Tests und Neugierige in der Konsole
window.eternity = { ki, regler, GUETE, charaktere, zuPerson, get denkt() { return denkt; }, get sim() { return sim; }, get haupt() { return haupt; }, orte, reise, besuche, ladeStand, sichern, blick, erde, effekte, U, renderer, setzeWelt, oberflaeche, Simulation, film(sek) { for (let t = 0; t < sek; t += 1 / 30) male(1 / 30); zuletzt = performance.now(); }, vor(n) { for (let i = 0; i < n; i++) sim.schritt(); sim.signale.length = 0; oberflaeche(); } };
