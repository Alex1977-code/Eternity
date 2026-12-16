// Kleine Hilfen für richtiges Deutsch in zusammengesetzten Sätzen: Regionen und Staatsformen mit Artikel und Fall,
// Einzahl und Mehrzahl, Zahlwörter, große Zahlen, Beinamen im Fall, Aufzählungen. Reine Funktionen, kein Zufall, keine Darstellung.

export const gross = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
export const klein = (s) => (s ? s[0].toLowerCase() + s.slice(1) : s);
const NF0 = new Intl.NumberFormat('de-DE'), NF1 = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 });

// ---------- Namen: keine Wörter und keine Ersatzschreibung (ae, oe, ue) in erfundenen Namen (äh, öh, üh). Ohne Zufall, damit die Reihen der Läufe gleich bleiben ----------
// Ersatz mit gleich vielen Buchstaben: Gespräche dauern nach der Länge ihrer Sätze (beziehungen.js), und kein Name darf die Läufe verschieben
const GESPERRT = { Kein: 'Kiin', Habe: 'Hobe', Aha: 'Aho', Rabe: 'Rabu', Hain: 'Hoin', Rain: 'Roin', Hake: 'Hako', Bein: 'Boin', Moin: 'Muin', Moor: 'Moar', Kain: 'Kaon', Ain: 'Aon', Haha: 'Hoha', Rake: 'Roke', Mohn: 'Muhn' };
export function bereinigeName(n) {
  n = n.replace(/^Ae/, 'Äh').replace(/^Oe/, 'Öh').replace(/^Ue/, 'Üh').replace(/ae/g, 'äh').replace(/oe/g, 'öh').replace(/ue/g, 'üh');
  return GESPERRT[n] ?? n;
}

// ---------- Streuung ohne sim.z (die Weltläufe bleiben bitgleich): aus Schlüsseln wird eine Zahl 0 bis 1 ----------
export function streue(...a) {
  let h = 0x9e3779b9;
  for (const x of a) { const s = typeof x === 'string' ? x : String(x | 0); for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 0x85ebca6b); h ^= h >>> 13; } h = Math.imul(h ^ 0x27d4eb2f, 0xc2b2ae35); h ^= h >>> 16; }
  return (h >>> 0) / 4294967296;
}
export const waehle = (liste, ...schluessel) => liste[Math.floor(streue(...schluessel) * liste.length) % liste.length];

// ---------- Orte: nom (der Nahe Osten) · akk (den Nahen Osten) · dat (dem Nahen Osten) · in (im Nahen Osten) · nach (in den Nahen Osten) · mz (Mehrzahl: erklären sich) ----------
// Schlüssel ist der Name in REGIONEN. Ohne Eintrag gilt ein Name ohne Artikel (Kanada, Westeuropa, China).
const R = (nom, akk, dat, wo, wohin, mz = false) => ({ nom, akk, dat, in: wo, nach: wohin, mz });
const OHNE = (n) => R(n, n, n, `in ${n}`, `nach ${n}`);
export const ORTSFORMEN = {
  'Nordamerika Ost': R('der Osten Nordamerikas', 'den Osten Nordamerikas', 'dem Osten Nordamerikas', 'im Osten Nordamerikas', 'in den Osten Nordamerikas'),
  'Nordamerika West': R('der Westen Nordamerikas', 'den Westen Nordamerikas', 'dem Westen Nordamerikas', 'im Westen Nordamerikas', 'in den Westen Nordamerikas'),
  'Anden': R('die Anden', 'die Anden', 'den Anden', 'in den Anden', 'in die Anden', true),
  'Pampa': R('die Pampa', 'die Pampa', 'der Pampa', 'in der Pampa', 'in die Pampa'),
  'Mittelmeer': R('der Mittelmeerraum', 'den Mittelmeerraum', 'dem Mittelmeerraum', 'im Mittelmeerraum', 'in den Mittelmeerraum'),
  'Südliches Afrika': R('das südliche Afrika', 'das südliche Afrika', 'dem südlichen Afrika', 'im südlichen Afrika', 'ins südliche Afrika'),
  'Naher Osten': R('der Nahe Osten', 'den Nahen Osten', 'dem Nahen Osten', 'im Nahen Osten', 'in den Nahen Osten'),
  'Japan und Korea': { ...OHNE('Japan und Korea'), mz: true },
  'ferne Küsten': R('die fernen Küsten', 'die fernen Küsten', 'den fernen Küsten', 'an fernen Küsten', 'zu fernen Küsten', true),
};
export const ortsform = (name) => ORTSFORMEN[name] || OHNE(name);
// fall: nom akk dat in nach. gross: erster Buchstabe groß (Satzanfang)
export const ortFall = (name, fall = 'nom', g = false) => { const s = ortsform(name)[fall] ?? name; return g ? gross(s) : s; };
const AKK_PRAEP = new Set(['über', 'durch', 'gegen', 'um', 'für', 'ueber']), KONTRAKTION = { in: 'im', an: 'am', bei: 'beim', von: 'vom', zu: 'zum' };
// Ort mit Verhältniswort, im richtigen Fall und mit Verschmelzung: ortMit('Anden', 'in') = in den Anden; ('Naher Osten', 'In') = Im Nahen Osten; ('Anden', 'über') = über die Anden
export function ortMit(name, praep) {
  const p = praep.toLowerCase(), f = ortsform(name);
  if (p === 'nach') return praep[0] === 'N' ? gross(f.nach) : f.nach;
  if (p === 'in' && f.dat !== f.nom) { const s = f.in; return praep[0] === 'I' ? gross(s) : s; }
  const rest = AKK_PRAEP.has(p) ? f.akk : f.dat, neu = rest.startsWith('dem ') && KONTRAKTION[p] ? `${KONTRAKTION[p]} ${rest.slice(4)}` : `${p} ${rest}`;
  return praep[0] === praep[0].toUpperCase() ? gross(neu) : neu;
}
// Verb passend zum Ort als Satzgegenstand: ortVerb('Anden', 'erklärt sich', 'erklären sich')
export const ortVerb = (name, ein, mehr) => (ortsform(name).mz ? mehr : ein);

// ---------- Reiche: Reiche der Völker tragen den Namen des Volks („die Merni“, Mehrzahl), erfundene Länder nicht („Karessa“) ----------
export const reichNom = (r) => (r.volk != null ? `die ${r.name}` : r.name);
export const reichDat = (r) => (r.volk != null ? `den ${r.name}` : r.name);
export const reichWo = (r) => (r.volk != null ? `bei den ${r.name}` : `in ${r.name}`);
export const reichVerb = (r, ein, mehr) => (r.volk != null ? mehr : ein);

// ---------- Staatsformen mit Artikel (art in STAATEN, Nennfall) ----------
export function fallVonArtikel(art, fall) {
  const m = /^(der|die|das) (.*)$/.exec(art); if (!m || fall === 'nom') return art;
  const [, a, n] = m, w = a === 'die' ? 'f' : a === 'das' ? 's' : 'm';
  if (fall === 'akk') return `${a === 'der' ? 'den' : a} ${n}`;
  if (fall === 'dat') return `${w === 'f' ? 'der' : 'dem'} ${n}`;
  return art;
}

// ---------- Beinamen im Fall: „der Gütige“ -> „den Gütigen“, „die Fromme“ -> „der Frommen“ ----------
export function beinameFall(b, fall = 'nom') {
  const m = /^(der|die) (.+e)$/.exec(b || ''); if (!m || fall === 'nom') return b || '';
  const [, a, adj] = m;
  if (a === 'der') return `${fall === 'akk' ? 'den' : fall === 'dat' ? 'dem' : 'des'} ${adj}n`;
  return fall === 'akk' ? b : `der ${adj}n`;
}
// Name mit Beinamen im richtigen Fall: ('Arivi', 'der Gütige', 'dat') = Arivi dem Gütigen
export const nameMitBeiname = (name, beiname, fall = 'nom') => (beiname ? `${name} ${beinameFall(beiname, fall)}` : name);
// „Arivi der Gütige“ als fertiger Text im Fall: ersetzt nur den Beinamen am Ende („…von Arivi der Gütige“ -> „…von Arivi dem Gütigen“)
export const beinameImText = (text, fall = 'dat') => String(text).replace(/ (der|die) ([A-ZÄÖÜ][a-zäöüß]*e)$/, (m, a, adj) => ` ${beinameFall(`${a} ${adj}`, fall)}`);
// Besitz: Arivis Platz, Max' Platz
export const besitz = (name) => (/[sxzß]$/i.test(name) ? `${name}'` : `${name}s`);

// ---------- Zahlen ----------
const WORT = ['null', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'];
// Zahlwort bis zwölf; g: m w s; fall: nom akk. Darüber Ziffern mit Tausenderpunkt.
export function zahlwort(n, g = 'm', fall = 'nom') {
  n = Math.round(n); if (n < 0 || n > 12) return NF0.format(n);
  if (n === 1) return g === 'w' ? 'eine' : g === 's' ? 'ein' : fall === 'akk' ? 'einen' : 'ein';
  return WORT[n];
}
// Zahl mit Hauptwort: stueck(1, 'Mensch', 'Menschen', 'm', 'akk') = einen Menschen; stueck(0, …) = keinen Menschen
export function stueck(n, ein, mehr, g = 'm', fall = 'nom') {
  n = Math.round(n);
  if (n === 0) return `keine ${mehr}`;
  return `${zahlwort(n, g, fall)} ${n === 1 ? ein : mehr}`;
}
export const menschen = (n, fall = 'nom') => (Math.round(n) === 1 ? (fall === 'akk' ? 'einen Menschen' : fall === 'dat' ? 'einem Menschen' : 'ein Mensch') : stueck(n, 'Mensch', 'Menschen'));
export const verbZahl = (n, ein, mehr) => (Math.round(n) === 1 ? ein : mehr);
// Große Zahlen: Menschen ab Millionen. x in Personen. 1 -> eine Million, 1,4 Milliarden, 2,5 Millionen, sonst Tausenderpunkt
export function grosseZahl(x) {
  if (x < 1e6) return NF0.format(Math.round(x));
  const m = Math.round(x / 1e5) / 10;                                   // Millionen mit einer Stelle
  if (m >= 999.95) { const g = Math.round(x / 1e8) / 10; return g === 1 ? 'eine Milliarde' : `${NF1.format(g)} Milliarden`; }
  if (m === 1) return 'eine Million'; return `${NF1.format(m)} Millionen`;
}
// x Menschen als Satzglied: ein Mensch, 40 Menschen, eine Million Menschen, 1,4 Milliarden Menschen
export const leute = (x, fall = 'nom') => (Math.round(x) === 1 ? menschen(1, fall) : `${grosseZahl(x)} Menschen`);
// Verluste ohne Nullen und mit richtiger Zahl: 110 Wesen und 0 Gebäude -> „110 Wesen“; 1 und 2 -> „ein Wesen und zwei Gebäude“. mz sagt, ob das Verb in der Mehrzahl steht
export function verluste(tote, haeuser) {
  const l = []; if (tote > 0) l.push(stueck(tote, 'Wesen', 'Wesen', 's')); if (haeuser > 0) l.push(stueck(haeuser, 'Gebäude', 'Gebäude', 's'));
  return { text: l.join(' und '), mz: l.length > 1 || tote > 1 || haeuser > 1 };
}
// Aufzählung: A, B und C
export const liste = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} und ${l[l.length - 1]}`);
// Namen mit „-s“ in Nennfall und Mehrzahl-Prüfung: sterben/stirbt
export const sterben = (n) => (n === 1 ? 'stirbt' : 'sterben');
