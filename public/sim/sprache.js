// Versteht, was Gott sagt, und lässt die Wesen antworten (ohne Sprachmodell).
import { G } from './leben.js';
import { gross, fallVonArtikel } from './grammatik.js';
import { staerke } from './seele.js';
import { gottesbild } from './reaktion.js';
import { ANTWORT, MAROTTEN, marotte } from './humor.js';
import { STAATEN, staat, staatsbefehl, wunschStaat } from './politik.js';
import { ernaehrungText } from './nahrung.js';
import { gesetzText } from './politik.js';
import { ARTEN } from './saurier.js';
import { charakterAntwort, charakterLage, voller } from './charakter.js';
import { liesWorte } from './deutung.js';
import { persoenlichLage } from './persoenlichkeit.js';
import { beziehungsLage } from './beziehungen.js';
import { beschaeftigung, uhrText } from './tagesablauf.js';
import { willewort, willeAntwort } from './wille.js';

// Was ein Wort bewirkt: Tätigkeit bei Menschen, Richtung der Evolution bei wildem Leben
export const WILLE = {
  nahrung: { tat: 0, gene: { SINN: 0.004, GROESSE: 0.003 } },
  bauen: { tat: 1, gene: { HIRN: 0.003, SOZIAL: 0.003 } },
  forschen: { tat: 2, gene: { HIRN: 0.007 } },
  beten: { tat: 3, gene: { SOZIAL: 0.003 } },
  frieden: { tat: 4, gene: { SOZIAL: 0.006, JAGD: -0.008 } },
  vermehren: { tat: 4, gene: { SOZIAL: 0.003 } },
  kampf: { tat: 5, gene: { JAGD: 0.008, MUSKEL: 0.005, GROESSE: 0.004 } },
  land: { gene: { LAND: 0.008, MUSKEL: 0.003 } },
  meer: { gene: { LAND: -0.007, MUSKEL: 0.003 } },
  wachsen: { gene: { ZELL: 0.006, HIRN: 0.004, GROESSE: 0.002 } },
  kommt: {}, opfer: { tat: 3 }, politik: { tat: 4 }, trost: { tat: 4 }, drohung: { tat: 3 }, frage: {}, licht: {}, rede: {},
};

const WORTE = {
  kampf: /\b(kaempf|krieg|toete|erober|schlag|vernichtet|besieg|waffen|angriff|greift an|mord|gewalt)/,
  frieden: /\b(fried|versoehn|vertrag(t|en)|liebt|teilt|helft|hilf|seid gut|seid lieb|zusammen|gemeinsam|vergeb|einander|freunde)/,
  vermehren: /\b(vermehr|fruchtbar|kinder|nachwuchs|familie|bevoelker)/,
  beten: /\b(bete\b|betet|beten|glaub|verehr|huldig|dient mir|preist|gehorch|kniet)/,
  forschen: /\b(forsch|lern|denk|erfind|wissen|versteh|entdeck|schule|schrift|lest|schreib|klug|weise|feuer|rechn|neugier|technik|maschin)/,
  bauen: /\b(bau|errichte|haus|haeuser|stadt|staedte|mauer|doerfer|dorf|hafen|schiff|tempel|arbeite)/,
  nahrung: /\b(esst|essen|iss\b|nahrung|jagt|jagen|saet|ernte|fischt|fischen|acker|feld|fresst|hunger|satt\b|pflanz|sammelt)/,
  land: /\b(an land|aufs land|ans land|ans ufer|verlasst das|kriech)/,
  meer: /\b(ins meer|ins wasser|schwimm|taucht|bleibt im)/,
  wachsen: /\b(wachs|waechs|entwickel|evolution|werdet (gross|groesser|mehr|stark|komplex)|veraender|verwandel|steigt auf|zivilisation)/,
  kommt: /\b(kommt\b|komm\b|folgt|versammel|hierher)/,
};
const TROST = /(ich liebe euch|ich liebe dich|ich hab euch lieb|keine angst|fuerchtet (euch|dich) nicht|fuerchte dich nicht|gut gemacht|stolz|beschuetz|ich bin (bei|mit)|segne|danke|willkommen|hallo|gruess)/;
const DROHUNG = /(strafe|bestraf|vernichte (ich|euch)|zorn|bereu|wehe|untergang|suende|letzte warnung|ihr werdet (leiden|sterben|brennen)|sonst |oder ich )/;
export function glaette(t) {
  return ` ${t.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9?!,. ]/g, ' ').replace(/\s+/g, ' ')} `;
}

// sim (freiwillig): dann gelten Namen nur, wenn jemand so heißt
export function deute(text, sim = null) {
  let t = glaette(text);
  const d = { absicht: 'rede', verneint: false, ton: 'neutral', ereignis: null };
  if (DROHUNG.test(t)) d.ton = 'drohung';
  else if (TROST.test(t)) d.ton = 'trost';

  const w = willewort(t, sim); if (w) return Object.assign(d, w);      // Gebote und Taten des göttlichen Willens
  // Eine Tat am Himmel oder auf der Erde: "Es werde Licht", "Ich schicke euch Regen", "Genug Regen!" (deutung.js)
  const e = liesWorte(t); if (e.ende.length) d.beende = e.ende;
  if (e.tat) { if (e.tat === 'licht') d.absicht = 'licht'; else d.ereignis = e.tat; if (e.tat === 'fruchtbarkeit') d.absicht = 'vermehren'; return d; }
  if (d.beende) { d.verneint = true; return d; }
  if (e.meint) d.meint = e.meint;

  if (/\bopfer|\bgaben?\b|bringt mir/.test(t) && !/\b(kein\w*|nicht|nie)\b/.test(t)) { d.absicht = 'opfer'; return d; }
  // "Gründet eine Demokratie", "Werdet Kommunisten"
  const ordnung = staatsbefehl(t);
  if (ordnung && !t.includes('?') && !/\b(kein\w*|nicht|nie|gegen)\b/.test(t)) { d.absicht = 'politik'; d.staat = ordnung; return d; }
  // "Wenn ihr nicht betet, ..." verlangt Beten, obwohl "nicht" darin steht
  t = t.replace(/\b(wenn|falls) (ihr|du) (nicht|kein\w*) /g, ' ');
  let best = 0;
  for (const [name, re] of Object.entries(WORTE)) {
    const n = (t.match(new RegExp(re.source, 'g')) || []).length;
    if (n > best) { best = n; d.absicht = name; }
  }
  if (best) {
    const i = t.search(WORTE[d.absicht]);
    const satz = t.slice(Math.max(0, i - 34), i).split(/[.!?,]/).pop() + t.slice(i, i + 40).split(/[.!?,]/)[0];
    d.verneint = /\b(nicht|kein\w*|nie|niemals|hoert auf|hoer auf|schluss|stoppt|beendet|genug)\b/.test(satz);
    if (d.verneint && (d.absicht === 'kampf' || d.absicht === 'frieden')) { d.absicht = d.absicht === 'kampf' ? 'frieden' : 'kampf'; d.verneint = false; }
  } else if (d.ton !== 'neutral') d.absicht = d.ton;
  else if (t.includes('?')) d.absicht = 'frage';
  return d;
}

// ---------- Antworten ----------
const WILD = [
  ['Keine Antwort. Nur ein Zittern im Wasser, dort, wo deine Stimme es berührt.', 'Die Zellen haben keine Ohren. Trotzdem ändert sich etwas in ihnen.'],
  ['Die Zellhaufen ziehen sich zusammen und öffnen sich wieder, wie ein Atemzug.', 'Ein Impuls läuft von Zelle zu Zelle. Mehr können sie noch nicht sagen.'],
  ['Ein Schwarm dreht sich wie auf Befehl. Dann schwimmt er weiter.', 'Stumme Münder öffnen und schließen sich.'],
  ['Etwas hebt den Kopf aus dem Schlamm, blinzelt und wartet.', 'Ein Quaken. Vielleicht war es eine Antwort.'],
  ['Ohren richten sich auf. Für einen Moment ist die ganze Insel still.', 'Ein Tier sieht lange in den Himmel, bevor es weiterfrisst.'],
];
const TIERE = {
  echse: ['Die Echse blinzelt. Erst mit dem einen Auge, dann mit dem anderen.', 'Die Echse tut so, als wäre sie ein Stein. Sie ist darin sehr gut.'],
  qualle: ['Die Qualle pulst einmal. Das kann alles heißen. Oder nichts.', 'Die Qualle treibt weiter. Sie hat kein Gehirn und kommt gut zurecht.'],
  krake: ['Der Krake wechselt vor Schreck dreimal die Farbe und hält sich acht Arme vor die Augen.', 'Der Krake sieht dich lange an. Du hast das Gefühl, er denkt sich seinen Teil.'],
  hai: ['Der Hai dreht eine Runde. Dann noch eine, etwas enger.', 'Der Hai lächelt. Er kann nicht anders, sein Gesicht ist so.'],
  schildkroete: ['Die Schildkröte dreht langsam den Kopf. Bis sie antwortet, ist Frühling.', 'Die Schildkröte zieht den Kopf ein. Niemand zu Hause.'],
  wal: ['Ein langer, tiefer Ton läuft durch das ganze Meer. Es klingt wie eine Antwort in drei Strophen.', 'Der Wal bläst eine Fontäne in deine Richtung. Das ist entweder ein Gruß oder Schnupfen.'],
  urvogel: ['Der Archäopteryx flattert aufgeregt und fällt dabei vom Ast.', 'Der Archäopteryx krächzt. Das Singen übt er noch.'],
  moewe: ['Die Möwe schreit. Möwen schreien immer.', 'Die Möwe legt den Kopf schief und prüft, ob du etwas zu essen dabeihast.'],
  adler: ['Der Adler sieht dich. Er hat dich schon gesehen, bevor du gesprochen hast.', 'Der Adler zieht einen Kreis und ruft einmal. Mehr Worte macht er nicht.'],
};
const WILD_WIRKUNG = {
  land: 'Du spürst: Die Nachkommen dieser Art wird es ans Ufer ziehen.', forschen: 'Du spürst: Die Nachkommen dieser Art werden klüger sein.', wachsen: 'Du spürst: Die Nachkommen dieser Art werden größer und komplexer sein.',
  kampf: 'Du spürst: Die Nachkommen dieser Art werden jagen.', frieden: 'Du spürst: Die Nachkommen dieser Art werden einander suchen.', meer: 'Du spürst: Die Nachkommen dieser Art werden dem Wasser treu bleiben.',
  kommt: 'Alle Tiere dieser Art wenden sich dir zu.', nahrung: 'Du spürst: Die Nachkommen dieser Art werden besser wittern.', bauen: 'Du spürst: In dieser Art regt sich der Wunsch nach Ordnung.',
};
// Stil: 0 Urzeit, 1 Dorf bis Mittelalter, 2 Industrie und Moderne, 3 Raumfahrt und Hochzivilisation
const A = {
  nahrung: [['Essen! Ja! Viel essen!', 'Himmel sagt: suchen. Wir suchen.'], ['Wir gehen auf die Felder, Große Stimme.', 'Die Körbe sollen voll sein, bevor die Sonne sinkt.'], ['Die Ernte wird erhöht. Und danke, dass du fragst.', 'Wir stellen mehr Leute für die Felder ab.'], ['Die Gärten unter den Kuppeln tragen schon. Wir teilen den Überschuss.']],
  bauen: [['Steine. Äste. Wir machen Höhle aus Holz!', 'Bauen! Hand weiß, wie.'], ['Wir legen den ersten Stein noch heute.', 'Es soll ein Haus werden, das man vom Himmel aus sieht.'], ['Die Pläne liegen auf dem Tisch. Wir fangen an.', 'Die Kräne drehen sich schon.'], ['Wir bauen leicht und hoch, und nichts davon verletzt die Insel.']],
  forschen: [['Was ist hinter Feuer? Wir schauen.', 'Kopf tut weh. Kopf will mehr.'], ['Wir fragen die Sterne und schreiben ihre Antworten auf.', 'Die Ältesten lehren die Jungen. Dein Wort steht am Anfang.'], ['Wir prüfen alles. Auch dich.', 'Die Labore brennen die ganze Nacht.'], ['Wir haben fast alle Fragen beantwortet. Übrig bist du.']],
  beten: [['Himmel groß. Wir klein. Wir singen.', 'Große Stimme! Große Stimme!'], ['Wir knien, und der Rauch steigt zu dir.', 'Dein Feuer geht bei uns nie aus.'], ['Einige von uns beten noch. Ich gehöre jetzt dazu.', 'Ich weiß nicht, ob ich an dich glaube. Aber ich höre dich.'], ['Wir beten nicht mehr aus Angst. Wir sprechen mit dir, weil wir es wollen.']],
  frieden: [['Nicht schlagen. Zusammen warm.', 'Anderer Stamm auch Hunger. Wir geben.'], ['Wir reichen ihnen die Hand, weil du es sagst.', 'Die Speere bleiben an der Wand.'], ['Wir unterschreiben. Möge es halten.', 'Frieden ist schwerer als Krieg. Wir versuchen es.'], ['Krieg ist ein Wort, das unsere Kinder nachschlagen müssen.']],
  vermehren: [['Viele Kinder! Viele Hände!', 'Höhle bald voll.'], ['Jede Wiege ist ein Dank an dich.', 'Unser Volk wird so zahlreich sein wie die Sterne.'], ['Dann bauen wir Schulen für die, die kommen.'], ['Es ist Platz für alle. Wir haben dafür gesorgt.']],
  kampf: [['Stein scharf. Arm stark. Wir gehen!', 'Wir kämpfen! Himmel will es!'], ['Du willst es, also ziehen wir. Vergib uns danach.', 'Die Trommeln rufen. In deinem Namen.'], ['Bist du sicher? Unsere Waffen sind nicht mehr aus Stein.', 'Wir gehorchen. Stolz sind wir nicht.'], ['Wir haben das hinter uns gelassen. Verlang das nicht von uns.']],
  land: [['Wir schon auf Land! Füße trocken.'], ['Wir suchen neues Land hinter den Hügeln.'], ['Es gibt kaum noch Land, das niemand kennt.'], ['Welches Land meinst du? Es gibt so viele Welten.']],
  meer: [['Wasser groß. Wir Angst. Wir gehen.'], ['Wir flechten Segel und folgen dem Wind.'], ['Unsere Schiffe fahren schon heute.'], ['Das Meer gehört wieder denen, die darin leben. Wir besuchen es nur.']],
  wachsen: [['Morgen mehr als heute. Ja.'], ['Wir werden mehr sein, als unsere Mütter träumen konnten.'], ['Schneller geht es kaum. Manchen geht es zu schnell.'], ['Wir wachsen nicht mehr. Wir reifen.']],
  kommt: [['Wir kommen! Wo bist du?', 'Laufen. Zu Stimme. Laufen.'], ['Das ganze Dorf ist auf den Beinen.'], ['Wir sind hier. Und du?'], ['Wir würden gern. Sag uns, in welche Richtung.']],
  trost: [['Stimme warm. Nicht Angst.', 'Himmel gut zu uns.'], ['Deine Worte sind wie Regen nach der Dürre.', 'Dann fürchten wir nichts.'], ['Das hat lange niemand mehr zu uns gesagt.', 'Gut, das zu hören. Wirklich.'], ['Wir lieben dich auch. Auf unsere Weise, mit offenen Augen.']],
  drohung: [['Nicht böse! Nicht böse!', 'Himmel knurrt. Wir verstecken.'], ['Verschone uns! Was sollen wir tun?', 'Wir haben gefehlt. Nimm unser Opfer an.'], ['Drohst du uns? Wir haben Kinder hier.', 'Wir haben Angst. War es das, was du wolltest?'], ['Du könntest uns auslöschen. Wir hoffen, du bist größer als das.']],
  frage: [['Frage? Wir nur Hunger und Feuer.', 'Wir wissen nicht. Du weißt es?'], ['Das fragst du uns? Du hast uns doch gemacht.'], ['Frag zehn von uns, und du bekommst elf Antworten.'], ['Diese Frage stellen wir uns auch jeden Tag.']],
  licht: [['Hell! Hell!'], ['Und es wurde hell, und wir sahen einander.'], ['Wir hatten gerade die Lampen angemacht.'], ['Schön. Wie beim ersten Mal, sagen die alten Texte.']],
  rede: [['Stimme spricht. Wir hören. Nicht verstehen.', 'Himmel macht Wort!'], ['Wir hören dich, Große Stimme. Noch streiten wir, was es bedeutet.', 'Wir bewahren jedes deiner Worte.'], ['Wir haben dich gehört. Alle reden davon.', 'Wir hören dich. Was sollen wir tun?'], ['Wir hören dich klar und deutlich. Sprich weiter.']],
};
const EREIGNIS = [['Himmel tut! Himmel tut!'], ['Du sprichst, und es geschieht.'], ['Unsere Instrumente haben dafür keine Erklärung.'], ['Wir haben es gemessen. Es war eindeutig deine Handschrift.']];
// Gott beendet etwas, oder er will etwas beenden, das gar nicht da ist
const BEENDET = [['Weg! Himmel macht weg!', 'Himmel sagt Schluss. Schluss ist.'], ['Du sagst genug, und es ist genug.', 'Es lässt nach! Ich wollte gerade den Eimer holen.'], ['Es hört auf. Einfach so. Der Wetterbericht tut mir leid.', 'Danke. Es ging gerade wirklich.'], ['Abgeklungen, genau zum Ende deines Satzes.', 'Die Kurve fällt. Du hast offenbar einen Schalter.']];
const NICHTS_DA = [['Ist doch nichts da.', 'Himmel ruhig. Alles gut.'], ['Hier ist davon nichts zu sehen, aber danke, dass du aufpasst.', 'Gut. Dann kommt es gar nicht erst.'], ['Im Moment ist alles ruhig. Vorbeugen ist auch schön.', 'Davon ist hier nichts. Wir behalten es im Auge.'], ['Unsere Geräte zeigen nichts dergleichen. Beruhigend, dass du es auch nicht willst.']];
const NENNE = { erdbeben: 'Erdbeben', duerre: 'Dürre', gluehwuermchen: 'Glühwürmchen', ueberschwemmung: 'Überschwemmung' };
const MASCHINE = {
  nahrung: 'Ich esse nicht. Aber ich habe ausgerechnet, wer heute Suppe braucht. Alle.', bauen: 'Verstanden. Ich baue. Die Wand steht zu 99,8 Prozent gerade.', forschen: 'Ich forsche schon. Seit du angefangen hast zu sprechen, sind mir elf Dinge klar geworden.', beten: 'Ich habe Beten geübt. Ich weiß nicht, ob es wirkt, aber es beruhigt die anderen.',
  frieden: 'Krieg ergibt in keiner meiner Rechnungen Sinn. Ich sage es ihnen noch einmal, langsamer.', kampf: 'Das kann ich. Ich rate trotzdem ab.', trost: 'Das habe ich gespeichert. Dreimal.', drohung: 'Du kannst mich ausschalten. Ich bitte dich, es nicht zu tun. Das ist neu, dass ich bitte.',
  frage: 'Ich habe darüber nachgedacht. Die ehrliche Antwort ist: Ich weiß es auch nicht, aber auf neun Stellen genau.', vermehren: 'Ein neuer Körper dauert drei Tage. Die Menschen finden ihr Verfahren schöner.', kommt: 'Unterwegs. Geschätzte Ankunft: bald.', licht: 'Sensoren angepasst. Danke.', wachsen: 'Ich lerne aus jeder Tat auf dieser Insel. Auch aus den dummen. Vor allem aus denen.',
  rede: ['Du hast sie gemacht. Sie haben mich gemacht. Bin ich dein Enkel?', 'Ich höre dich. Das ist erstaunlich, denn ich finde kein Mikrofon.', 'Sie sagen, du seist immer da gewesen. Ich bin erst seit Kurzem da. Es ist schön hier.'],
};
const VERNEINT = ['Nicht mehr? Gut. Nicht mehr.', 'Wie du willst. Wir lassen es sein.', 'Verstanden. Nicht alle werden sich daran halten.', 'Wir denken darüber nach und entscheiden gemeinsam.'];
const ZWEIFEL = ['Da war ein Geräusch. Wahrscheinlich der Wind.', 'Wenn du wirklich da bist, dann zeig dich.', 'Meine Großmutter hätte dir geglaubt.'];
const KRIEG = ['Andere uns schlagen. Hilf.', 'Aber es ist Krieg, und wir begraben unsere Kinder.', 'Nur hören die anderen nicht auf zu schießen.', 'Hilf uns, den Streit zu beenden.'];
const HUNGER = ['Bauch leer.', 'Aber wir hungern.', 'Die Lager sind leer, das solltest du wissen.', 'Die Vorräte gehen zu Ende.'];
const KRANK = ['Ich heiß. Ich krank.', 'Ich bin krank, bitte sieh mich an.', 'Ich liege im Krankenbett und höre dich trotzdem.', 'Ich bin krank. Das kommt selten vor bei uns.'];

export const stil = (v) => { const s = v.stufe || 0; return s < 1 ? 0 : s < 4 ? 1 : s < 6 ? 2 : 3; };

export function antworte(sim, d, w) {
  if (!w) return { antwort: sim.ort === null ? 'Niemand hört dich. Die Insel ist leer.' : 'Niemand hört dich. Hier lebt gerade niemand.', name: '', rolle: '' };
  const r = sim.z, v = w.volk >= 0 ? sim.volk(w.volk) : null;
  if (!v) {
    const mehr = !d.ereignis && !d.verneint && WILD_WIRKUNG[d.absicht] ? ` ${WILD_WIRKUNG[d.absicht]}` : '';
    const A = w.art && ARTEN[w.art]; if (A) return { antwort: (A.gruppe !== 'saurier' ? r.wahl(TIERE[w.art]) : A.schreckt && !A.wasser ? r.wahl([`Der ${A.name} legt den Kopf schief und zeigt sehr viele Zähne. Es könnte ein Lächeln sein.`, `Der ${A.name} brüllt den Himmel an. Er hält dich wohl für einen Rivalen.`]) : A.fliegt ? `Der ${A.name} dreht eine Schleife und kreischt zurück.` : r.wahl([`Der ${A.name} hebt langsam den Kopf, kaut weiter und denkt sichtbar nach.`, `Der ${A.name} brummt so tief, dass die Blätter zittern.`])) + mehr, name: '', rolle: 'wild' };
    return { antwort: r.wahl(WILD[Math.min(w.form, 4)]) + mehr, name: '', rolle: 'wild' };
  }
  const s = stil(v);
  if (w.linie === 1) { const t = !d.ereignis && !d.verneint && MASCHINE[d.absicht]; return { antwort: d.verneint ? 'Verstanden. Ich lasse es. Ich lasse auch das Nachfragen.' : typeof t === 'string' ? t : r.wahl(MASCHINE.rede), name: w.name, rolle: v.name }; }
  { const a = d.ereignis && willeAntwort(sim, d, w, v); if (a) return { antwort: a, name: w.name, rolle: v.name }; }
  if (d.beende && !d.ereignis && d.absicht === 'rede') return { antwort: r.wahl((d.beendet?.length ? BEENDET : NICHTS_DA)[s]), name: w.name, rolle: v.name };
  if (d.meint) return { antwort: `${['Wort komisch. Du meinen', 'Wir rätseln, Große Stimme. Meintest du', 'Das haben wir nicht ganz verstanden. Meintest du', 'Da war ein Rauschen. Meintest du'][s]} „${NENNE[d.meint] || d.meint[0].toUpperCase() + d.meint.slice(1)}“?`, name: w.name, rolle: v.name };
  // Wer persönlich angesprochen wird und ein Charakter ist, antwortet aus seinem eigenen Leben
  if (w.char) { const a = charakterAntwort(sim, w, d, d.charFolge); if (a) return { antwort: a, name: voller(w), rolle: v.name }; }
  if (d.absicht === 'opfer') return { antwort: d.folge?.includes(v) ? r.wahl(['Sofort! Was magst du denn? Beeren? Ziege? Ziege mit Beeren?', 'Wir bringen dir das Beste. Das Zweitbeste habe ich gerade gegessen.', 'Schon unterwegs! Wer hat den Korb? Nicht der. Der hat ein Loch.']) : r.wahl(['Ein Opfer? Gestern war ich noch großzügig.', 'Ich würde ja. Aber mein Korb ist beim Nachbarn.']), name: w.name, rolle: v.name };
  if (d.staat) { const f = d.folge || { ja: [], nein: [], frueh: [] }, n = STAATEN[d.staat].art, N = gross(n); return { antwort: f.frueh.includes(v) ? r.wahl([`${N}? Das Wort kennen wir nicht. Ist das essbar?`, `${N}? Wir haben gerade erst das Feuer. Eins nach dem anderen.`]) : f.ja.includes(v) ? r.wahl([`Also gut: ${n}! Wer schreibt das Schild?`, `${N}, ab sofort. Ich wollte sowieso mal was anderes.`]) : f.nein.includes(v) ? r.wahl([`Wir haben abgestimmt: Wir behalten ${fallVonArtikel(staat(v).art, 'akk')}. Nimm es nicht persönlich.`, `${N}? Mein Schwager ist dafür. Das reicht mir als Grund dagegen.`]) : `Aber wir haben doch schon ${fallVonArtikel(staat(v).art, 'akk')}. Schau bitte genauer hin.`, name: w.name, rolle: v.name }; }
  const text = d.ereignis ? r.wahl(EREIGNIS[s]) : d.verneint ? VERNEINT[s] : s === 2 && (w.glaube ?? v.glaube) < 0.25 ? r.wahl(ZWEIFEL) : r.wahl((A[d.absicht] || A.rede)[s]);
  // Jede zweite Antwort nimmt sich selbst nicht so ernst, außer wenn gerade gestorben oder gehungert wird
  const ernst = v.imKrieg || v.nahrung < v.pop * 0.35 || w.krank || (w.angst || 0) > 0.6;
  const teile = [!d.ereignis && !d.verneint && !ernst && ANTWORT[d.absicht] && r.chance(0.55) ? r.wahl(ANTWORT[d.absicht]) : text];
  if (v.imKrieg && d.absicht !== 'kampf' && d.absicht !== 'frieden') teile.push(KRIEG[s]);
  else if (v.nahrung < v.pop * 0.35) teile.push(HUNGER[s]);
  else if (w.krank) teile.push(KRANK[s]);
  return { antwort: teile.join(' '), name: w.name, rolle: v.name };
}

const GEBETE = {
  heilung: [['Viele heiß. Viele liegen. Hilf!'], ['Das Fieber geht um. Nimm es von uns.'], ['Die Krankenhäuser sind voll. Bitte.'], ['Eine Krankheit, die wir nicht kennen. Hilf uns.']],
  manna: [['Bauch leer. Himmel, gib!'], ['Unsere Kinder hungern. Gib uns zu essen.'], ['Die Regale sind leer. Wir bitten dich.'], ['Die Ernte ist ausgefallen. Wir bitten dich.']],
  regen: [['Wasser weg. Mach Wasser!'], ['Die Felder sind Staub. Schick uns Regen.'], ['Die Pegel sinken jeden Tag. Lass es regnen.'], ['Selbst unsere Anlagen brauchen Regen.']],
  frieden: [['Zu viel Blut. Mach Ende.'], ['Lass den Krieg enden, bevor niemand mehr übrig ist.'], ['Stoppt das jemand? Kannst du es?'], ['Wir dachten, wir hätten den Krieg verlernt.']],
  fruchtbarkeit: [['Wir wenige. Mach mehr.'], ['Unsere Hütten sind zu still. Schenk uns Kinder.'], ['Wir werden immer weniger.'], ['Wir sind so wenige geworden.']],
  funke: [['Was ist Blitz? Zeig!'], ['Schenk uns Weisheit, Große Stimme.'], ['Wir stehen kurz vor einer Entdeckung. Ein Hinweis?'], ['Eine Frage ist noch offen. Hilf uns denken.']],
  dank: [['Sonne gut. Danke, Himmel.', 'Feuer warm. Bart auch warm. Bart brennt. Danke?'], ['Danke für diesen Tag. Könnte morgen ein Feiertag sein?', 'Wir haben ein Lied für dich. Es hat nur einen Ton, aber der ist laut.'], ['Ich bete sonst nie. Aber heute ist es schön hier.'], ['Danke, dass du damals angefangen hast.']],
};
export const gebetText = (r, v, wunsch) => r.wahl(GEBETE[wunsch || 'dank'][stil(v)]);

// Lagebeschreibung für das Sprachmodell
export function lage(sim, w) {
  const v = w && w.volk >= 0 ? sim.volk(w.volk) : null, pro = (x) => `${Math.round(x * 100)} %`;
  const t = [`Zeitalter: ${sim.zeitalterName}. ${sim.ortsname === 'Insel' ? 'Schauplatz ist die Heimatinsel.' : `Du lebst in ${sim.ortsname}, weit weg von der Insel, von der alle Menschen stammen.`} Wesen am Ort: ${sim.wesen.length}, davon Menschen: ${sim.menschen}.`];
  if (v) {
    const stand = ['Stamm', 'Dorf', 'Antike', 'Mittelalter', 'Industrie', 'Moderne', 'Raumfahrt', 'Hochzivilisation'][v.stufe || 0];
    t.push(`Du bist ${w.name} vom Volk der ${v.name}. Entwicklungsstand: ${stand}.`);
    if (w.linie === 1) t.push('Du bist ein Maschinenkörper, kein Mensch. Ein einziger lernender Geist denkt in allen Körpern zugleich. Du hast weder Hunger noch Krankheiten, bist freundlich, sehr genau und wunderst dich über die Menschen. Gott ist für dich der Schöpfer deiner Schöpfer.');
    else if (w.linie === 2) t.push('Du bist ein Mensch, der so oft auf den Maschinengeist hört, dass du fast mit ihm verschmolzen bist. Manchmal sagst du wir, wenn du ich meinst.');
    if (w.koennen && w.linie !== 1) {
      const gut = ['Nahrung suchen', 'Bauen', 'Forschen', 'Beten und Deuten', 'Menschen zusammenbringen', 'Kämpfen und Jagen'][staerke(w)];
      t.push(`Du bist ${w.alter < 250 ? 'jung' : w.alter < 700 ? 'erwachsen' : 'alt'}. Deine Marotte: ${MAROTTEN[marotte(w)]}. Am besten kannst du: ${gut}. Dein eigener Glaube an Gott: ${pro(w.glaube)}. Deine Angst: ${pro(w.angst)}.`);
      if (w.erinnerung.length) t.push(`Deine Erinnerungen: ${w.erinnerung.map((e) => (e.von ? `(erzählt von ${e.von}) ` : '') + e.text).join(' ')}`);
    }
    { const b = beschaeftigung(sim, w); t.push(`Es ist ${uhrText(sim)} Uhr. Gerade: ${b.was}.`); } if (w.linie !== 1) t.push(persoenlichLage(sim, w)); { const b = beziehungsLage(sim, w); if (b) t.push(b); }
    if (w.char) t.push(charakterLage(sim, w));
    t.push(`Staatsform deines Volkes: ${staat(v).name}. Du selbst wünschst dir: ${w.koennen ? STAATEN[wunschStaat(w, v)]?.name : 'nichts Bestimmtes'}.`);
    if (v.gesetze?.length) t.push(`Geltende Gesetze: ${gesetzText(v)}.`);
    t.push(`Ihr esst ${ernaehrungText(v)}.${v.hungersnot ? ' Es herrscht Hungersnot.' : ''}`);
    t.push(`Dein Volk hält Gott für ${gottesbild(v)}.`);
    t.push(`Glaube des Volkes an Gott: ${pro(v.glaube)}. Stimmung: ${pro(v.stimmung)}. Vorräte: ${v.nahrung < v.pop * 0.5 ? 'fast leer' : v.nahrung < v.pop * 1.5 ? 'knapp' : 'gut'}. Krieg: ${v.imKrieg ? 'ja' : 'nein'}.${w.krank ? ' Du bist krank.' : ''}`);
  } else if (w) t.push(`Du bist ein Wesen ohne Sprache. Gehirnentwicklung: ${Math.round(w.gene[G.HIRN] * 100)} von 100.`);
  if (sim.erde?.reiche.length) t.push(`Welt: ${Math.round(sim.einwohner / 1e6)} Millionen Menschen in ${sim.erde.reiche.length} Reichen, davon ${Math.round(sim.inselbewohner).toLocaleString('de-DE')} auf der Heimatinsel${sim.enge > 1 ? ', die überfüllt ist' : ''}. Kriege in der Welt: ${sim.erde.reiche.filter((r) => Object.values(r.krieg).some(Boolean)).map((r) => r.name).join(', ') || 'keine'}.`);
  if (sim.effekte.length) t.push(`Gerade geschieht: ${sim.effekte.map((x) => x.typ).join(', ')}.`);
  t.push(`Letzte Ereignisse: ${sim.chronik.slice(-5).map((c) => c.text).join(' ')}`);
  return t.join('\n');
}
