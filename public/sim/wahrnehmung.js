// Wahrnehmung: Was in der Nähe geschieht, erreicht jeden, und jeder antwortet anders. Feuer, Unfall, Streit, Hochzeit, Regen, Nacht, ein Fremder.
// Ein Geschehen ist ein Reiz auf einem groben Raster. Wer in seine Zelle schaut, bemerkt ihn genau einmal und entscheidet nach Wesensart,
// Angst, Können, Beziehung, Entfernung, Erfahrung und dem eigenen Kultur-Netz. Kein sim.z, kein Speicheranfall, solange nichts Neues geschieht.
import { klemme } from './zufall.js';
import { G } from './gene.js';
import { lerne, K_EIN } from './gehirn.js';
import { I, streu, zug, erfahre } from './persoenlichkeit.js';
import { schlaeft } from './tagesablauf.js';
import { B, eintrag, finde, stelleVor, erlebnis, meide, retteZuerst, verwandt } from './beziehungen.js';
import { MEHR_SAETZE } from './reiztexte.js';

// ---------- Was man tun kann ----------
// z: Züge mit Gewicht, a: Wirkung der Angst, re: Darstellung (w.re.art), n: Dauer, l: Erfahrungsfach (0 helfen, 1 fliehen, 2 zuschauen, 3 beten, 4 spotten), t: passende Tat im Kultur-Netz, ab: frühestens ab Stufe
const R = (z, a, re, n, l, t = -1, ab = 0) => ({ z, a, re, n, l, t, ab });
export const REAKTION = {
  helfen: R([[I.GUETE, 0.9], [I.MUT, 0.8], [I.FLEISS, 0.2]], -0.9, 'herbei', 70, 0, 4), fliehen: R([[I.MUT, -1.1], [I.NEUGIER, -0.2]], 1.1, 'flucht', 26, 1), gaffen: R([[I.NEUGIER, 0.8], [I.FLEISS, -0.3]], -0.3, 'herbei', 46, 2), filmen: R([[I.NEUGIER, 0.5], [I.GESELLIG, 0.5], [I.GUETE, -0.5]], -0.3, 'staunen', 44, 2, -1, 5),
  beten: R([[I.TREUE, 0.9]], 0.4, 'verneigen', 40, 3, 3), lachen: R([[I.FROHSINN, 0.8], [I.GUETE, -0.6]], -0.5, 'staunen', 26, 4), troesten: R([[I.GUETE, 1], [I.GESELLIG, 0.4]], -0.4, 'herbei', 60, 0, 4), schlichten: R([[I.GUETE, 0.7], [I.MUT, 0.4], [I.GESELLIG, 0.4]], -0.5, 'herbei', 50, 0, 4),
  schimpfen: R([[I.REIZBAR, 1.1], [I.ORDNUNG, 0.3]], -0.2, 'staunen', 26, 4), davonstehlen: R([[I.GUETE, -0.7], [I.MUT, -0.5], [I.FLEISS, -0.3]], 0.3, 'flucht', 14, 4), ignorieren: R([[I.NEUGIER, -0.9], [I.MUT, 0.1]], -0.5, '', 0, 4), warnen: R([[I.GUETE, 0.5], [I.GESELLIG, 0.6]], 0, 'jubel', 26, 0, 4),
  staunen: R([[I.NEUGIER, 0.6]], 0, 'staunen', 34, 2), freuen: R([[I.FROHSINN, 0.7], [I.GUETE, 0.4]], -0.4, 'jubel', 30, 0), tanzen: R([[I.FROHSINN, 0.7], [I.GESELLIG, 0.6], [I.GENUSS, 0.3]], -0.6, 'jubel', 50, 0, 4), naehern: R([[I.NEUGIER, 0.7], [I.GESELLIG, 0.7], [I.MUT, 0.3]], -0.5, 'herbei', 40, 2, 4),
  misstrauen: R([[I.GUETE, -0.6], [I.ORDNUNG, 0.3], [I.MUT, -0.3]], 0.5, 'staunen', 30, 1), ausweichen: R([[I.GESELLIG, -0.8], [I.MUT, -0.4]], 0.4, 'flucht', 16, 1), unterstellen: R([[I.ORDNUNG, 0.5], [I.MUT, -0.3], [I.GENUSS, 0.3]], 0.3, 'herbei', 90, 1), schatten: R([[I.GENUSS, 0.5], [I.FLEISS, -0.6]], 0, 'herbei', 80, 1),
  heim: R([[I.ORDNUNG, 0.5], [I.EULE, -0.8]], 0.3, 'herbei', 60, 1), licht: R([[I.MUT, -0.5], [I.ORDNUNG, 0.4]], 0.4, 'staunen', 24, 1), essen: R([[I.GENUSS, 1.1]], -0.4, 'herbei', 44, 2, 0), geniessen: R([[I.GENUSS, 0.5], [I.NEUGIER, 0.3], [I.FLEISS, -0.5]], -0.3, 'staunen', 46, 2), trauern: R([[I.GUETE, 0.7]], 0, 'verneigen', 44, 3, 3),
};
const NAMEN = Object.keys(REAKTION);
// ---------- Was geschehen kann ----------
// d: wie lange es zu bemerken ist, gut: -1 schlimm, 0 neutral, 1 schön, k: mögliche Antworten mit Grundneigung, laut: verscheucht Tiere
const E = (d, gut, laut, k) => ({ d, gut, laut, k: Object.entries(k).map(([n, x]) => [n, REAKTION[n], x]) });
export const REIZ = {
  feuer: E(180, -1, 1, { helfen: 0.7, fliehen: 0.5, gaffen: 0.4, filmen: 0.4, warnen: 0.3, beten: 0, schimpfen: -0.3, davonstehlen: -0.2, lachen: -1.4 }), explosion: E(90, -1, 1, { fliehen: 0.9, helfen: 0.3, gaffen: 0.2, filmen: 0.3, warnen: 0.1, beten: 0.1, davonstehlen: 0 }),
  unfall: E(140, -1, 0.4, { helfen: 0.8, gaffen: 0.4, filmen: 0.3, lachen: -0.2, schimpfen: -0.1, troesten: 0.2, davonstehlen: -0.1, ignorieren: 0 }), schiffbruch: E(200, -1, 0.3, { helfen: 0.8, gaffen: 0.5, beten: 0.2, warnen: 0.2, filmen: 0.3, ignorieren: -0.3 }), absturz: E(200, -1, 1, { helfen: 0.7, fliehen: 0.4, gaffen: 0.4, filmen: 0.4, beten: 0.2, davonstehlen: -0.3 }),
  streit: E(60, -1, 0.1, { gaffen: 0.5, schlichten: 0.2, lachen: 0.3, schimpfen: 0.1, ausweichen: 0.2, ignorieren: 0.4 }), hochzeit: E(110, 1, 0, { freuen: 0.6, tanzen: 0.5, essen: 0.4, filmen: 0.1, lachen: -0.1, schimpfen: -0.2, ignorieren: 0.1 }), geburt: E(90, 1, 0, { freuen: 0.6, naehern: 0.5, beten: 0, ignorieren: 0.3, schimpfen: -0.5 }),
  tod: E(80, -1, 0, { trauern: 0.5, beten: 0.3, troesten: 0.3, gaffen: 0, fliehen: -0.3, ignorieren: 0 }), tier: E(70, 0, 0.2, { gaffen: 0.4, fliehen: 0.3, naehern: 0, warnen: 0.2, filmen: 0.2, ignorieren: 0.3 }), rettung: E(70, 1, 0, { freuen: 0.8, staunen: 0.2, beten: 0.1, schimpfen: -0.4 }),
  regen: E(160, 0, 0, { unterstellen: 0.6, ignorieren: 0.4, schimpfen: 0.2, tanzen: -0.2, freuen: 0 }), gewitter: E(160, -1, 0.6, { unterstellen: 0.8, fliehen: 0.2, beten: 0.2, staunen: 0.1, schimpfen: 0, ignorieren: 0 }), hitze: E(200, 0, 0, { schatten: 0.6, schimpfen: 0.3, ignorieren: 0.4, geniessen: -0.1 }),
  regenbogen: E(140, 1, 0, { staunen: 0.6, freuen: 0.2, beten: 0.1, filmen: 0.1, ignorieren: 0 }), nacht: E(160, 0, 0, { heim: 0.5, licht: 0.4, staunen: 0, ignorieren: 0.4, geniessen: 0 }), gebaeude: E(160, 1, 0, { naehern: 0.3, staunen: 0.3, freuen: 0.1, schimpfen: 0.1, ignorieren: 0.4 }),
  fremder: E(60, 0, 0, { naehern: 0.4, misstrauen: 0.3, ausweichen: 0, ignorieren: 0.3 }), rivale: E(40, -1, 0, { ausweichen: 0.6, schimpfen: 0.1, ignorieren: 0.3 }), aussicht: E(80, 1, 0, { geniessen: 0.6, filmen: 0, ignorieren: 0.3 }), essen: E(90, 1, 0, { essen: 0.7, ignorieren: 0, beten: -0.4 }),
  musik: E(120, 1, 0, { tanzen: 0.5, naehern: 0.3, geniessen: 0.2, schimpfen: 0, ignorieren: 0.2 }), fest: E(200, 1, 0.2, { tanzen: 0.6, essen: 0.5, freuen: 0.3, schimpfen: 0, ignorieren: 0 }), warnruf: E(30, -1, 1, { ignorieren: 1 }),
  unglueck: E(140, -1, 0.7, { helfen: 0.6, fliehen: 0.4, gaffen: 0.4, beten: 0.2, filmen: 0.2, ignorieren: 0 }), schoen: E(100, 1, 0, { freuen: 0.4, staunen: 0.4, naehern: 0.2, ignorieren: 0.2 }),
};

// ---------- Was man dabei sagt ----------
// „2|…“ heißt: erst ab Entwicklungsstufe 2
const SAETZE = {
  feuer: { helfen: ['Wasser! Eimer! Irgendwas Nasses!', 'Alle eine Kette bilden! Nicht so eine!', 'Ich gehe rein. Haltet mir den Hut.'], fliehen: ['Das brennt ja wirklich!', 'Ich hole Hilfe! Sehr weit weg!', 'Feuer! Und ich bin aus Fleisch!'], gaffen: ['Schön warm hat man es hier.', 'Von hier sieht man am besten.', 'Geht das noch lange?'], filmen: ['5|Das lade ich gleich hoch.', '5|Kann das Feuer bitte etwas nach links?'], warnen: ['Es brennt! Es brennt! Nein, kein Witz!', 'Feuer! Weckt die Langschläfer!'], beten: ['Schick Regen. Viel. Genau hierher.', 'Bitte, nicht auch noch die Vorräte!'], schimpfen: ['Wer hat da wieder mit Feuer gespielt?', 'Ich habe es ja gesagt. Niemand hört auf mich.'], davonstehlen: ['Ich war heute überhaupt nicht hier.', 'Wenn jemand fragt: Ich war angeln.'], lachen: ['Endlich mal gut geheizt!'] },
  explosion: { fliehen: ['Das war nicht der Donner!', 'Meine Ohren klingeln. Ich gehe ran, aber woanders.', 'Weg! Weg! Weg!'], helfen: ['Ist da noch jemand drin?', 'Ich komme! Nicht bewegen!'], gaffen: ['Was war das? Und kommt da noch eins?', 'Da fehlt jetzt ein Dach.'], filmen: ['5|Habt ihr das drauf? Ich habe nur meinen Schuh.'], davonstehlen: ['Ich habe nichts angefasst. Fast nichts.'], warnen: ['Alle weg da! Das raucht noch!'], beten: ['Warst du das da oben? Oder wir?'] },
  unfall: { helfen: ['Ich halte dich. Schau nicht nach unten.', 'Platz da! Ich habe so etwas schon einmal gesehen!', 'Ganz ruhig. Einer von uns beiden muss es sein.'], gaffen: ['Das sah schmerzhaft aus.', 'Macht mal Platz, ich sehe nichts.', 'Ist das Bein immer so?'], lachen: ['Noch mal! Ich habe geblinzelt!', 'Haltungsnote sieben.'], filmen: ['5|Kannst du noch einmal so hinfallen?'], troesten: ['Das wird wieder. Es ist nur dein Lieblingsbein.', 'Drück meine Hand. Nicht so fest.'], davonstehlen: ['Ich habe nichts gesehen. Und es war schlimm.', 'Ich kann kein Blut sehen. Schönen Tag noch.'], schimpfen: ['Augen auf beim Gehen!'], ignorieren: ['Das passiert hier öfter.', 'Hat jemand etwas gehört? Nein? Gut.'] },
  schiffbruch: { helfen: ['Werft ein Seil! Und haltet das andere Ende fest!', 'Ich schwimme raus!'], gaffen: ['Das Schiff ist ja unten viel größer.', 'So liegt es auch schön.'], beten: ['Gib sie wieder her, Meer.'], warnen: ['Mensch über Bord! Mehrere!'] },
  absturz: { helfen: ['Da sind Menschen drin! Los!', 'Alle hin! Ihr auch!'], fliehen: ['Es kommt von oben!', 'Der Himmel verliert Teile!'], gaffen: ['Das gehört doch nach oben.', 'Das war bestimmt eine Landung. So ähnlich.'], beten: ['Lass sie weich gefallen sein.'] },
  streit: { gaffen: ['Psst, jetzt wird es gut.', 'Hat jemand Nüsse dabei?', 'Ich stehe hier nur zufällig und sehr aufmerksam.'], schlichten: ['Aber, aber! Ihr habt beide unrecht.', 'Gebt euch die Hand. Nicht so!'], lachen: ['Besser als jedes Fest!', 'Ich setze drei Nüsse auf die lautere Seite.'], schimpfen: ['Ruhe! Hier wollen Leute schlecht gelaunt sein!'], ausweichen: ['Ich nehme den Umweg.', 'Nicht mein Streit. Noch nicht.'], ignorieren: ['Ach, die zwei schon wieder.'] },
  hochzeit: { freuen: ['Hoch! Hoch! Wo ist der Kuchen?', 'Ich weine nicht. Das ist Rauch.'], tanzen: ['Macht Platz, ich tanze! Mehr Platz!'], essen: ['Ich bin nur für das Büfett hier.', 'Ich kenne niemanden, aber der Braten kennt mich.'], schimpfen: ['Das gebe ich drei Winter.'], lachen: ['Und das alles freiwillig!'], ignorieren: ['Schon wieder eine Hochzeit. Mein Hut ist noch nass von der letzten.'] },
  geburt: { freuen: ['Es ist da! Es ist sehr laut da!', 'Ganz die Eltern: klein und empört.'], naehern: ['Darf ich mal sehen? Oh. Es schaut zurück.'], ignorieren: ['Noch jemand, der mitisst.'], beten: ['Behüte das Kleine. Und die Nachtruhe.'], schimpfen: ['Und wer schläft jetzt? Keiner!'] },
  tod: { trauern: ['Mach es gut, du.', 'Eben war da noch jemand.'], beten: ['Nimm dich gut an. Wir vermissen hier jemanden.'], troesten: ['Komm her. Wir müssen nichts sagen.'], gaffen: ['Eben haben wir noch geredet.', 'So still war es hier noch nie.'], fliehen: ['Das steckt nicht an, oder?'], ignorieren: ['Ich schaue lieber auf die Wolken.'] },
  tier: { gaffen: ['Schau, wie es schaut!', 'Nicht bewegen. Es hält uns für Bäume.'], fliehen: ['Das hat Zähne! Viele!', 'Ich bin Beute! Ich bin eindeutig Beute!'], naehern: ['Na du? Beißt du? Aha.', 'Das will nur spielen. Glaube ich.'], warnen: ['Tier! Großes Tier! Das da!'], filmen: ['5|Bitte einmal in die Kamera fauchen.'], ignorieren: ['Das war schon vorher da.'] },
  rettung: { freuen: ['Gerettet! Alle! Auch die Ziege!', 'Das Mutigste, was ich je gesehen habe.'], staunen: ['Und ich dachte, bei uns kann man nur Suppe.'], beten: ['Danke. Dir auch, aber vor allem dir da unten.'], schimpfen: ['Und wer rettet meinen Gartenzaun?'] },
  regen: { unterstellen: ['Schnell unters Dach!', 'Nass werde ich lieber freiwillig.', 'Ich warte, bis der Himmel leer ist.'], ignorieren: ['Das bisschen Wasser.', 'Ich bin nicht aus Zucker. Leider.'], schimpfen: ['Gerade heute! Immer gerade heute!', 'Wer hat da wieder den Himmel aufgelassen?'], tanzen: ['Regentanz! Andersherum, er ist ja schon da!'], freuen: ['Die Rüben jubeln. Ich höre sie.'] },
  gewitter: { unterstellen: ['Rein! Alle rein! Auch die Gans!', 'Weg vom Baum, der sammelt Blitze!'], fliehen: ['Das zielt!'], beten: ['Ich nehme alles zurück, was ich gestern gesagt habe.'], staunen: ['Oha. Der war nah.'], schimpfen: ['Es geht auch leiser da oben!'], ignorieren: ['Das zieht vorbei. Das zieht immer vorbei.'] },
  hitze: { schatten: ['Schatten! Meiner! Ich war zuerst da.', 'Ich ziehe mit dem Baum um.'], schimpfen: ['Man könnte auf meinem Kopf Eier braten.', 'Wer hat die Sonne so nah gehängt?'], ignorieren: ['Warm? Ich merke nichts. Warum dreht sich alles?'], geniessen: ['Endlich sind die Füße aufgetaut.'] },
  regenbogen: { staunen: ['So bunt war es hier noch nie.', 'Wer hat das da hingemalt?'], freuen: ['Am Ende steht bestimmt Suppe!'], beten: ['Schön hast du das gemacht.'], filmen: ['5|Ohne Filter! Das glaubt mir keiner.'], ignorieren: ['Bunt. Und was bringt uns das?'] },
  nacht: { heim: ['Ich gehe heim, bevor die Schatten mitgehen.', 'Feierabend. Meine Augen haben schon zugemacht.'], licht: ['Macht mal jemand Licht? Ich sehe meine Füße nicht.', 'Da war ein Geräusch. Nein, da war ich.'], staunen: ['So viele Sterne. Wer zählt die alle?'], ignorieren: ['Die Nacht ist jung. Im Gegensatz zu mir.'], geniessen: ['Jetzt wird es erst gemütlich.'] },
  gebaeude: { naehern: ['Neu! Das muss ich anfassen.', 'Ich teste nur kurz die Tür.'], staunen: ['Gestern war da noch Wiese.', 'Das ist ja höher als ich!'], freuen: ['Ein Dach! Ein echtes! Fast dicht!'], schimpfen: ['Das steht genau in meiner Aussicht.', 'Früher war hier eine schöne Pfütze.'], ignorieren: ['Steht schief, aber es steht.'] },
  fremder: { naehern: ['Hallo! Woher? Wohin? Schon gegessen?', 'Ein neues Gesicht! Ich nehme es.'], misstrauen: ['Wir kennen uns nicht. Und zwar beide nicht. Verdächtig.', 'Ich behalte dich im Auge. Und die Hühner.'], ausweichen: ['Ich grüße erst ab dem dritten Treffen.'], ignorieren: ['Noch ein Gesicht. Ich habe schon genug davon.'] },
  rivale: { ausweichen: ['Oh, da vorn ist es plötzlich nicht so schön.', 'Falsche Richtung. Seit eben.'], schimpfen: ['Musst du hier stehen? Hier stehe sonst ich!'], ignorieren: ['Ich sehe niemanden. Besonders nicht da.'] },
  aussicht: { geniessen: ['Von hier oben sieht unser Dorf fast aufgeräumt aus.', 'Hier bleibe ich, bis ich Hunger habe.', 'Das da ist alles meins. Wenn man es nicht so genau nimmt.'], filmen: ['5|Noch ein Bild. Jetzt ohne meinen Daumen.'], ignorieren: ['Gras, Wasser, Himmel. Alles wie gehabt.'] },
  essen: { essen: ['Wird das noch gegessen? Jetzt ja.', 'Ich nehme nur ein Stück. Von jedem.'], beten: ['Danke für das Essen. Guten Appetit, ich fange schon an.'], ignorieren: ['Ich habe schon. Zweimal.'] },
  musik: { tanzen: ['Meine Füße haben angefangen. Ich gehe nur mit.', 'Das ist mein Lied! Wie heißt es?'], naehern: ['Spielt ihr auch etwas, das ich kenne?'], geniessen: ['Falsch gespielt, aber mit Herz.'], schimpfen: ['Ist das Musik, oder klemmt da jemand?'], ignorieren: ['Ich höre auf dem Ohr nichts. Zum Glück.'] },
  fest: { tanzen: ['Heute tanze ich! Haltet die Hühner fest!'], essen: ['Wo ist die Schlange für das Essen? Ich bin die Schlange.'], freuen: ['Ein Fest! Was feiern wir? Egal!'], schimpfen: ['Und morgen räumt es wieder keiner auf.'], ignorieren: ['Ich feiere innerlich.'] },
  unglueck: { helfen: ['Ich komme! Wo fange ich an?'], fliehen: ['Erst rennen, dann fragen!'], gaffen: ['So etwas habe ich noch nie gesehen. Noch einmal?'], beten: ['Wir könnten hier unten etwas Hilfe brauchen.'], ignorieren: ['Das klärt sich bestimmt von allein.'] },
  schoen: { freuen: ['Na bitte, es geht doch!'], staunen: ['Oh. Das ist aber hübsch.'], naehern: ['Das sehe ich mir aus der Nähe an.'], ignorieren: ['Schön. Und jetzt?'] },
};
for (const art in MEHR_SAETZE) for (const was in MEHR_SAETZE[art]) (SAETZE[art][was] ||= []).push(...MEHR_SAETZE[art][was]);
export { SAETZE as REIZSAETZE };
export const MASCHINENSATZ = { helfen: 'Hilfe wird geleistet. Bitte nicht treten.', fliehen: 'Gefahr erkannt. Ich gehe.', andere: 'Interessant. Ich speichere das.' };
function sage(art, was, w, stufe, salz) { const l = (SAETZE[art] || SAETZE.schoen)[was]; if (!l) return ''; let k = Math.floor(streu(w.id, salz, 121) * l.length); for (let i = 0; i < l.length; i++, k = (k + 1) % l.length) { const t = l[k], ab = t[1] === '|'; if (!ab) return t; if (+t[0] <= stufe) return t.slice(2); } return ''; }

// ---------- Reize ----------
// sim.reize: höchstens 32 Plätze, gespeichert. Das Raster hält je Zelle (8 Einheiten wie sim.gitter) einen Bitsatz der Plätze.
const PLAETZE = 32, GN = 25, RASTER = new WeakMap();
function raster(sim) { let r = RASTER.get(sim); if (!r) { RASTER.set(sim, r = { m: new Int32Array(GN * GN), n: 0, alle: 0, bis: 0 }); male(sim, r); } return r; }
function male(sim, r) {
  r.m.fill(0); r.n = 0; r.bis = 1e12; const l = sim.reize ||= [];
  for (let k = 0; k < l.length; k++) { const e = l[k]; if (!e) continue; r.n++; if (e.bis < r.bis) r.bis = e.bis; const weit = e.r + 6; for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) { const dx = i * 8 - 96 - e.x, dz = j * 8 - 96 - e.z; if (dx * dx + dz * dz < weit * weit) r.m[j * GN + i] |= 1 << k; } }
}
// Nur ein Platz hat sich geändert: Das spart das Neuzeichnen aller anderen
function maleEinen(r, k, e) { const bit = 1 << k, m = r.m; if (!e) { for (let i = 0; i < m.length; i++) m[i] &= ~bit; return; } const weit = (e.r + 6) ** 2; for (let j = 0; j < GN; j++) { const dz = j * 8 - 96 - e.z; for (let i = 0; i < GN; i++) { const dx = i * 8 - 96 - e.x, p = j * GN + i; if (dx * dx + dz * dz < weit) m[p] |= bit; else m[p] &= ~bit; } } }
// Trägt ein Geschehen ein. o: { art, stark 0..1, wer: id oder null, gut, opfer: [ids] }. Simulation.ereignisNahe reicht hierher durch.
export function ereignisNahe(sim, x, z, r, o = {}) {
  const art = REIZ[o.art] ? o.art : (o.gut ?? -1) < 0 ? 'unglueck' : 'schoen', S = REIZ[art], l = sim.reize ||= [], t = sim.takt; let frei = -1, schwach = 0, sw = 1e9;
  for (let k = 0; k < PLAETZE; k++) {
    const e = l[k]; if (!e) { if (frei < 0) frei = k; if (k >= l.length) break; continue; }
    if (e.art === art && Math.abs(e.x - x) + Math.abs(e.z - z) < 5 && t - e.ab < 40) { e.bis = Math.max(e.bis, t + S.d); return e; }      // dasselbe Feuer meldet sich nicht jeden Takt neu
    const q = e.stark + (e.bis - t) / 400; if (q < sw) { sw = q; schwach = k; }
  }
  const e = { nr: sim.reizNr = (sim.reizNr || 0) + 1, art, x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, r, stark: klemme(o.stark ?? 0.5), gut: o.gut ?? S.gut, wer: o.wer || 0, ab: t, bis: t + S.d }; if (o.opfer?.length) e.opfer = o.opfer.slice(0, 8); if (o.nur !== undefined) e.nur = o.nur;
  const q = raster(sim), platz = frei >= 0 ? frei : schwach; if (!l[platz]) q.n++; l[platz] = e; if (e.bis < q.bis) q.bis = e.bis; maleEinen(q, platz, e); return e;
}
const neueZeit = (sim, r) => { const l = sim.reize; r.bis = 1e12; for (let k = 0; k < l.length; k++) { if (!l[k]) continue; if (l[k].bis <= sim.takt) { l[k] = null; r.n--; maleEinen(r, k, null); } else if (l[k].bis < r.bis) r.bis = l[k].bis; } while (l.length && !l.at(-1)) l.pop(); };
// Die Nummer des zuletzt Bemerkten muss nur in den Spielstand, solange der Reiz noch lebt
export const merkNr = (sim, w) => { if (!w.wahr) return undefined; for (const e of sim.reize || []) if (e && e.nr <= w.wahr) return w.wahr; return undefined; };

// ---------- Die Antwort eines Menschen ----------
// Alle Neigungen werden verglichen, dazu etwas Streuung je Person und Ereignis: Dasselbe Feuer, zehn Leute, zehn Geschichten.
export function waehleAntwort(sim, w, e, d = Math.hypot(w.x - e.x, w.z - e.z)) {
  const S = REIZ[e.art], q = w.ich, b = w.band, st = sim.volk(w.volk)?.stufe || 0, nah = klemme(1.1 - d / (e.r + 1)), bez = e.wer ? eintrag(w, e.wer) : null, rel = bez ? bez[1] / 100 : 0, lieb = e.wer && w.liebe === e.wer, schlimm = e.gut < 0, kind = w.alter < 160, p = w.p, masch = w.linie === 1;
  let inNot = false; if (schlimm && w.liebe > 0 && !lieb) { const o = finde(sim, w.liebe); inNot = !!o && (o.x - e.x) ** 2 + (o.z - e.z) ** 2 < e.r * e.r * 0.2; }
  let best = 'ignorieren', bw = -1e9;
  for (let i = 0; i < S.k.length; i++) {
    const n = S.k[i][0], A = S.k[i][1]; if (A.ab > st || kind && (n === 'helfen' && e.stark > 0.5 || n === 'essen' && e.art === 'hochzeit' && w.alter < 60) || masch && A.l === 3) continue; let x = S.k[i][2] + A.a * (w.angst || 0); const z = A.z;
    for (let k = 0; k < z.length; k++) x += (zug(w, z[k][0]) - 50) * 0.02 * z[k][1];
    if (b) x += b[B.LERN + A.l] * 0.03;
    if (p) x += A.t >= 0 ? (p[A.t] - 0.17) * 0.7 : n === 'fliehen' ? (0.17 - p[5]) * 0.5 : 0;
    if (n === 'fliehen') x += schlimm ? e.stark * nah * 1.1 - (lieb || inNot ? 0.9 : 0) + (kind ? 0.5 : 0) : 0; else if (n === 'ignorieren') x -= e.stark * 1.3 * nah + (lieb ? 1 : 0); else if (n === 'beten' || n === 'trauern') x += ((w.glaube ?? 0.3) - 0.4) * 1.3 + (n === 'trauern' ? rel * 1.5 : 0);
    else if (A.l === 0 && schlimm) x += rel * 0.9 + (lieb ? 1.5 : 0) + (inNot ? 1.1 : 0) + (n === 'helfen' && w.koennen ? (w.koennen[4] + w.koennen[5] * 0.5) * 0.4 : 0); else if (A.l === 2 && schlimm) x -= lieb ? 1.6 : Math.max(0, rel) * 0.6; else if (n === 'lachen' || n === 'schimpfen') x -= rel * 0.8 + (lieb ? 0.8 : 0); else if (A.l === 0) x += rel * 0.5;
    const u = streu(w.id * 31 + i, e.nr, (sim.saat | 0) + 17); x -= 0.42 * Math.log(-Math.log(klemme(u, 1e-6, 0.999999))); if (x > bw) { bw = x; best = n; }
  }
  return best;
}
// Wetter und Tageszeit sind überall und gehen jeden an, der draußen ist. Anteil derer, die ihretwegen etwas tun
const WETTER = { regen: 0.5, gewitter: 1, hitze: 0.22, nacht: 0.22 }, KEIN_DACH = new Set(['feld', 'feuer', 'vieh', 'brunnen', 'park', 'windrad', 'denkmal', 'hafen', 'startrampe', 'arena']);
const ALLTAG = new Set(['regen', 'hitze', 'nacht', 'aussicht', 'gebaeude', 'fremder', 'rivale', 'essen', 'musik', 'regenbogen']);
const knappBei = (sim, w) => { const v = sim.volk(w.volk); return !!v && !!v.hungersnot; };
// Setzt die Antwort in Haltung, Weg und Worte um. Gottes Taten (w.re ohne was) haben Vorrang.
export function antworte(sim, w, e, was = null) {
  if (!w.ich || w.tot || e.wer === w.id) return ''; stelleVor(w); const t = sim.takt, ueberall = e.r > 90, dx = w.x - e.x, dz = w.z - e.z, d = ueberall ? 0 : Math.hypot(dx, dz), alltag = ALLTAG.has(e.art), wetter = ueberall && WETTER[e.art], redet = w.band[B.SPRICHT] > t, alt = w.re; if (alt && t < alt.ab + alt.rest && (!alt.was || e.stark < 0.5 || e.stark <= (alt.stark || 0))) return '';
  // Kleinkram übersieht, wer müde, satt an Eindrücken oder einfach gleichgültig ist
  if (wetter && (w.drin || knappBei(sim, w)) || redet && alltag) return '';      // Wer im Haus ist, merkt vom Regen nichts, wer redet, überhört Kleinkram
  if (alltag && !wetter && streu(w.id, e.nr, 131) > 0.25 + e.stark * 0.6 + (zug(w, I.NEUGIER) - 50) * 0.005) return ''; if ((e.art === 'geburt' || e.art === 'hochzeit') && streu(w.id, e.nr, 152) > 0.35 && !(e.wer && (w.liebe === e.wer || (eintrag(w, e.wer)?.[1] ?? 0) > 20))) return '';      // Fremdes Glück rührt nicht jeden
  if (w.betet && !(e.gut < 0 && e.stark > 0.5)) return ''; if (schlaeft(w) && !(e.gut < 0 && e.stark >= 0.5 && !alltag)) return '';      // Nur Lärm und Not wecken
  was ||= waehleAntwort(sim, w, e, d); const A = REAKTION[was], v = sim.volk(w.volk), st = v?.stufe || 0, text = w.linie === 1 ? MASCHINENSATZ[was] || MASCHINENSATZ.andere : sage(e.art, was, w, st, e.nr);
  const ab = t + 1 + Math.round(d / 7) + (w.id % 4); if (e.gut < 0 && !alltag) w.angst = klemme((w.angst || 0) + e.stark * klemme(1 - d / (e.r + 4)) * (0.35 - zug(w, I.MUT) * 0.002)); else if (e.gut > 0 && w.angst) w.angst *= 0.85;
  if (!A.re) { if (streu(w.id, e.nr, 132) < 0.5 && text && d < 16 && !redet) w.sagt = { text, bis: ab + 50 }; return was; }
  // Nicht alles ist einen Halt wert: Bei kleinen Dingen fällt meist nur ein Satz, und nach einer Pause kommt so bald keine zweite
  const nahstehend = e.wer && (w.liebe === e.wer || (eintrag(w, e.wer)?.[1] ?? 0) > 45), knapp = v && (v.hungersnot || v.nahrung < v.pop * 0.35), halt = e.gut < 0 && e.stark >= 0.6 && !alltag || wetter && streu(w.id, e.nr, 133) < wetter || w.band[B.MUSSE] <= t && (nahstehend && streu(w.id, e.nr, 135) < 0.5 || !knapp && streu(w.id, e.nr, 133) < e.stark * 0.25);
  if (!halt) { if (text && d < 12 && !redet && streu(w.id, e.nr, 134) < (wetter ? 0.25 : 0.4)) w.sagt = { text, bis: ab + 45 }; return was; } w.band[B.MUSSE] = ab + (wetter ? 300 : 700);
  let x = e.x, z = e.z, rest = Math.round(A.n * (0.25 + e.stark * 0.8)) + (w.id * 7 + e.nr) % 10, wen = 0, art = A.re, dach = 0;
  if (was === 'helfen' || was === 'troesten') { let o = null; if (w.liebe > 0 && e.gut < 0) { const p = finde(sim, w.liebe); if (p && (p.x - e.x) ** 2 + (p.z - e.z) ** 2 < e.r * e.r * 0.2) o = p; } o ||= e.opfer ? retteZuerst(sim, w, e.opfer) : finde(sim, e.wer); if (o && o !== w && (o.x - e.x) ** 2 + (o.z - e.z) ** 2 < 400) { x = o.x; z = o.z; wen = o.id; } }
  else if (was === 'gaffen' && d > 6) { x += dx / d * 4; z += dz / d * 4; } else if (was === 'unterstellen' || was === 'schatten' || was === 'heim' || was === 'fliehen' && ueberall) {      // zum nächsten Haus, am Abend zum eigenen
    let bd = 1600; const H = v?.haeuser; if (H) for (let i = 0; i < H.length; i++) { const h = H[i]; if (KEIN_DACH.has(h.typ) || h.bau < 0.9 || h.ruine) continue; let q = (h.x - w.x) ** 2 + (h.z - w.z) ** 2; if (was === 'heim' && h.id === w.haus && q < 1600) q = 0; if (q < bd) { bd = q; x = h.x; z = h.z; } }
    if (bd < 1600) { dach = 1; if (was === 'fliehen') { art = 'herbei'; rest += 40; } } else { x = w.x; z = w.z; rest = 24; if (was === 'fliehen') art = 'furcht'; } }
  else if (e.r > 90 && A.re !== 'flucht') { x = w.x + Math.cos(w.r) * 4; z = w.z + Math.sin(w.r) * 4; }      // was überall ist, hat keinen Ort
  w.re = { art, x, z, ab, rest, text, was, stark: e.stark }; if (dach) { w.re.dach = 1; if (e.art === 'gewitter') w.re.eilt = 1; } w.posse = null;
  if (was === 'warnen' && e.r < 40 && !e.kette) { e.kette = 1; e.r = Math.round(e.r * 1.35); male(sim, raster(sim)); }
  if (A.l === 0 && e.gut < 0 || was === 'fliehen' && !ueberall) { const L = sim.antworten ||= []; if (L.length < 24) L.push({ w: w.id, was, wer: wen, bis: ab + rest, stark: e.stark, e: Math.round((w.e || 0) * 100) / 100 }); }
  return was;
}

// Wer alt und satt an Jahren stirbt, um den trauern die, die ihn kannten. Fremde bekommen es selten überhaupt mit. Aus stirb(), bevor sich die Bande lösen.
export function abschied(sim, tot) {
  const e = { nr: sim.reizNr = (sim.reizNr || 0) + 1, art: 'tod', x: tot.x, z: tot.z, r: 9, stark: 0.4, gut: -1, wer: tot.id, ab: sim.takt, bis: sim.takt + 80 };
  for (const w of sim.wesen) {
    if (w.volk < 0 || w.tot || w === tot || !w.ich || (w.x - tot.x) ** 2 + (w.z - tot.z) ** 2 > 81) continue; const x = eintrag(w, tot.id), nah = w.liebe === tot.id || w.mutter === tot.id || tot.mutter === w.id || verwandt(w, tot) || !!x && (x[1] >= 20 || x[1] <= -45);
    if (nah || streu(w.id, e.nr, 151) < 0.02) antworte(sim, w, e);
  }
}

// ---------- Aus Erfahrung lernen ----------
// Wem eine Antwort gut bekommen ist, der gibt sie wieder: als Gewohnheit (band) und als ein Lernschritt im Kultur-Netz
export function bewerte(sim, w, was, lohn) {
  const A = REAKTION[was]; if (!A || !w || w.volk < 0) return; stelleVor(w); const i = B.LERN + A.l; w.band[i] = klemme(w.band[i] + Math.round(klemme(lohn, -1, 1) * 8), -31, 31);
  if (A.t >= 0 && w.linie !== 1 && w.ein?.length === K_EIN && w.verd && w.p && w.kultur) lerne(w.kultur, w.ein, w.verd, w.p, A.t, klemme(lohn, -1, 1), 0.12);
}
function pruefeAntworten(sim) {
  const L = sim.antworten; if (!L) return;
  for (let i = L.length - 1; i >= 0; i--) {
    const a = L[i]; if (sim.takt < a.bis) continue; L.splice(i, 1); const w = finde(sim, a.w); if (!w) continue; const schaden = Math.max(0, a.e - w.e - 0.2) * 2 + (w.krank ? 0.2 : 0);
    if (a.was === 'fliehen') { if (a.stark > 0.6) bewerte(sim, w, a.was, 0.15); continue; } const o = a.wer ? finde(sim, a.wer) : null;
    if (o && (o.x - w.x) ** 2 + (o.z - w.z) ** 2 < 100) { bewerte(sim, w, a.was, 0.7 - schaden); if (a.was === 'helfen') erlebnis(sim, o, w, a.stark > 0.6 ? 'gerettet' : 'geholfen'); else erlebnis(sim, o, w, 'getroestet'); if (a.stark > 0.6) { erfahre(w, 'erfolg', 0.4); ereignisNahe(sim, w.x, w.z, 12, { art: 'rettung', stark: 0.5, wer: w.id, gut: 1 }); } }
    else bewerte(sim, w, a.was, (a.wer ? -0.35 : 0.2) - schaden);
  }
}

// ---------- Tiere ----------
// Krach verscheucht, Leises macht neugierig. Wer zur Herde hält, warnt sie: Der Ruf ist selbst ein Reiz, aber nur für die eigene Art.
function tierAntwort(sim, w, e, d) {
  const S = REIZ[e.art], q = w.ich; if (w.form < 2 || !q || w.schreck) return; const sippe = w.art || w.sippe; if (e.nur !== undefined && e.nur !== sippe) return; if (w.form === 2 && !w.art && d > e.r * 0.5) return;
  const furcht = S.laut * e.stark * (1.25 - d / (e.r + 1)) - (q[I.MUT] - 50) * 0.006 - w.gene[G.JAGD] * 0.15, ab = sim.takt + 1 + Math.round(d / 9);
  if (S.laut && furcht > 0.16) { w.schreck = { x: e.x, z: e.z, gut: -1, ab, rest: 12 + Math.round(furcht * 16) }; if (e.nur === undefined && q[I.GESELLIG] > 55 && e.stark > 0.35 && streu(w.id, e.nr, 141) < 0.3) ereignisNahe(sim, w.x, w.z, 13, { art: 'warnruf', stark: 0.7, gut: -1, nur: sippe }); }
  else if (S.laut < 0.3 && e.art !== 'regen' && e.art !== 'nacht' && q[I.NEUGIER] > 62 && d < 16 && streu(w.id, e.nr, 142) < 0.4) w.schreck = { x: e.x, z: e.z, gut: 1, ab, rest: 14 };
}

// ---------- Umwelt ----------
// Wetter, Hitze und Einbruch der Nacht werden einmal beim Wechsel zum Reiz. stunde: Uhr der Welt, -1 ohne Uhr
const NASS = { regen: 1, gewitter: 2, hurrikan: 2, hagel: 2 };
function umwelt(sim, stunde) {
  let nass = 0; for (const e of sim.effekte) { const k = NASS[e.typ]; if (k > nass && e.rest > 20) nass = k; } const heiss = (sim.trocken > 0.45 || sim.erwaermung > 0.5) && (stunde < 0 || stunde > 11 && stunde < 16), nacht = stunde >= 21 || stunde >= 0 && stunde < 5, bunt = sim.effekte.some((e) => e.typ === 'regenbogen');
  const neu = nass + (heiss ? 4 : 0) + (nacht ? 8 : 0) + (bunt ? 16 : 0), alt = sim.umweltStand || 0; if (neu === alt) return; sim.umweltStand = neu; const ruf = (art, stark) => ereignisNahe(sim, 0, 0, 160, { art, stark });
  if (nass && nass > (alt & 3)) ruf(nass === 2 ? 'gewitter' : 'regen', nass === 2 ? 0.6 : 0.5); if (heiss && !(alt & 4)) ruf('hitze', 0.3); if (nacht && !(alt & 8)) ruf('nacht', 0.4); if (bunt && !(alt & 16)) ruf('regenbogen', 0.6);
}
// Kleine Dinge nebenbei: Fremde, Rivalen, eine schöne Aussicht. Je zehn Takte sehen sich ein paar Leute um.
let fremd = null, ich = null; const sucheFremd = (o) => { if (!fremd && o.volk >= 0 && o.volk !== ich.volk && !o.tot && (o.x - ich.x) ** 2 + (o.z - ich.z) ** 2 < 36) fremd = o; };
function umsehen(sim) {
  const l = sim.wesen, n = Math.min(6, 1 + (l.length / 150 | 0));
  for (let i = 0; i < n; i++) {
    const w = l[Math.floor(streu(sim.takt, i, (sim.saat | 0) + 151) * l.length)]; if (!w || w.tot || w.volk < 0 || !w.ich || w.re || w.flieht || w.krank) continue; const nr = sim.takt * 8 + i;
    const r = meide(sim, stelleVor(w), 5); if (r) { antworte(sim, w, { nr, art: 'rivale', x: r.x, z: r.z, r: 8, stark: 0.6, gut: -1, wer: r.id }); continue; }
    fremd = null; ich = w; if (sim.voelker.length > 1) sim.nachbarn(w.x, w.z, sucheFremd, 6); if (fremd && !eintrag(w, fremd.id)) { antworte(sim, w, { nr, art: 'fremder', x: fremd.x, z: fremd.z, r: 9, stark: sim.volk(w.volk)?.krieg[fremd.volk] ? 0.9 : 0.5, gut: 0, wer: fremd.id }); continue; }
    const h = sim.welt.h(w.x, w.z) - sim.welt.meer; if ((h > 5.5 || h < 0.6 && h > 0) && streu(w.id, nr, 152) < 0.3) antworte(sim, w, { nr, art: 'aussicht', x: w.x + Math.cos(w.r) * 5, z: w.z + Math.sin(w.r) * 5, r: 9, stark: 0.5, gut: 1, wer: 0 });
  }
}
// Was man gerade um sich hat, färbt auch die nächste Entscheidung im Kultur-Netz
export function wahrnehmungsNeigung(sim, w, aus) {
  const r = RASTER.get(sim); if (!r || !r.n) return aus; let m = r.m[zelle(w)]; const l = sim.reize;
  while (m) { const k = 31 - Math.clz32(m); m &= ~(1 << k); const e = l[k]; if (!e || (w.x - e.x) ** 2 + (w.z - e.z) ** 2 > e.r * e.r) continue; const s = e.stark; if (e.art === 'regen' || e.art === 'gewitter') { aus[0] -= 0.15 * s; aus[2] += 0.2 * s; } else if (e.art === 'nacht' || e.art === 'hitze') aus[1] -= 0.15 * s; else if (e.art === 'fest' || e.art === 'musik' || e.art === 'hochzeit') aus[4] += 0.7 * s; else if (e.art === 'essen') aus[0] += 0.6 * s; else if (e.gut < 0 && e.art !== 'warnruf') { aus[4] += s * (zug(w, I.GUETE) - 35) * 0.018 + (w.band ? w.band[B.LERN] * 0.02 : 0); aus[3] += s * ((w.glaube ?? 0) - 0.4) * 0.8; } }
  return aus;
}
const zelle = (w) => { const i = ((w.x + 100) / 8) | 0, j = ((w.z + 100) / 8) | 0; return (j < 0 ? 0 : j > 24 ? 24 : j) * GN + (i < 0 ? 0 : i > 24 ? 24 : i); };

// ---------- Ein Takt ----------
// Vor der Schleife über die Wesen aufrufen. Jedes Wesen schaut in jedem vierten Takt in seine Zelle.
export function wahrnehmungsTakt(sim, stunde = -1) {
  const t = sim.takt; if (t % 10 === 0) { umwelt(sim, stunde); umsehen(sim); pruefeAntworten(sim); } const r = raster(sim); if (!r.n) return; if (t >= r.bis) { neueZeit(sim, r); if (!r.n) return; }
  const l = sim.wesen, m = r.m, R_ = sim.reize;
  for (let i = t & 3; i < l.length; i += 4) {
    const w = l[i]; let k = m[zelle(w)]; if (k === 0 || w.tot) continue; const alt = w.wahr || 0; let e = null, ed = 0, es = -1, neu = alt;
    while (k) { const s = 31 - Math.clz32(k); k &= ~(1 << s); const q = R_[s]; if (!q || q.nr <= alt) continue; const d = Math.sqrt((w.x - q.x) ** 2 + (w.z - q.z) ** 2); if (d > q.r) continue; if (q.nr > neu) neu = q.nr; const x = q.stark * (1.2 - d / (q.r + 1)); if (x > es) { es = x; e = q; ed = d; } }
    if (!e) continue; w.wahr = neu; if (w.volk >= 0) { if (e.art !== 'warnruf') antworte(sim, w, e); } else tierAntwort(sim, w, e, ed);
  }
}
export const antwortNamen = NAMEN;
