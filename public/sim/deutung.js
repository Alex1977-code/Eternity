// Welche Tat meint Gott mit diesem Satz? Ein Stichwort allein genügt nicht: „Schutz vor dem Meteor“, „Genug Regen!“ und „Wer hat den Blitz geschickt?“
// enthalten alle ein Unglück und wollen keins. Deshalb wird jeder Satzteil für sich gelesen: Ist das Wort Gegenstand des Befehls oder nur Bezug
// (gegen, vor, nach, von …)? Wird gefragt, erzählt, verneint, beendet, geheilt, geschützt? Erst zuletzt zählt der Befehl.
import { WORT } from './phaenomene.js';

// Themen: je Tat der ganze Ausdruck, so wie er im geglätteten Satz steht. Spezielles vor Allgemeinem; bei Überschneidung gewinnt der längere Ausdruck
const THEMEN = {
  goldregen: /\bgoldregen\b|\b(gold|geld|muenzen) (soll\w* )?(regnen?|vom himmel( fallen| regnen)?|fallen)\b|\b(es )?regne\w* (gold|geld|muenzen)\b|\bgold\b/, meerteilen: /\b(meer|wasser|see)\w* (soll\w* )?(sich )?(teil\w*|weich\w*|oeffne\w*)( (dich|sich))?|\bteile? (dich|das)? ?(meer|wasser)\b/, garten: /\bparadies\w*|\bgarten eden\b|\bgarten\b/, lawine: /\blawinen?\b/,
  hitzewelle: /\bhitzewellen?\b|\bhundstage\b|\bhitze\b/, feuerregen: /\bfeuerregen\b|\b(es )?regne\w* (feuer|glut)\b|\bfeuer (soll )?(regnen?|vom himmel( fallen| regnen)?|fallen)\b/, froschplage: /\bfroschplagen?\b|\b(es )?regne\w* froesche\b|\bfroeschen?\b/, tierzug: /\bvogelzug\w*|\bwalwanderung\w*|\bzugvoegel\w*|\b(voegel|wale|schwalben|kraniche|stoerche)\w* (soll\w* )?(nach sueden )?(zieh\w*|wander\w*)/,
  nachtwolken: /\b(leuchtende |silberne )?nachtwolken\b/, bluete: /\bbluetenzeit|\bbluetenpracht|\bkirschbluet\w*|\b(alles|baeume|baum|land|insel|wiesen?|felder|blumen|natur|welt) (soll\w* )?(\w+ )?(er|auf)?blueh\w*|\bin (voller )?bluete( stehen)?\b|\berblueh\w*|\bfruehling\b/, herbstlaub: /\b(goldene[rn]? )?herbst\b|\bherbstlaub|\bbuntes laub|\b(blaetter|laub) (soll\w* )?(sich )?(bunt|golden|faerben|fallen)( werden)?/,
  polartag: /\bmitternachtssonne\b|\bpolartag\w*|\bsonne (soll )?(heute )?(nicht|nie) (mehr )?untergeh\w*/,
  ...WORT,
  regenbogen: /\bregenb(ogen|oegen)\w*/, sonnensturm: /\bsonnenst(urm|uerme)\w*|\bsonneneruption/, jungbrunnen: /\bjungbrunnen|\bewige[rn]? jugend|\bverjueng\w*|\bwieder jung\b/, schutz: /\bschutz(engel|schild|kuppel|mantel)\w*/, saurier: /\b\w*saurier\w*|\bdinos?\b/,
  finsternis: /\b(sonnen)?finsternis\w*|\bsonne (soll )?(sich )?verdunkel\w*|\bsonne (soll )?(sich )?verfinster\w*|\b(es )?werde (dunkel|nacht|finster)\b|\bes (soll|moege) (dunkel|nacht|finster) werden\b/,
  ernte: /\b(reiche|gute|grosse|fette|volle|ueppige|reichliche|tolle|super)[nrs]? ernten?\b|\berntesegen|\bvolle (speicher|lager|kornkammern)/, quelle: /\b(wasser|heil)?quellen?\b(?! (des|der|allen|deiner) )/, engel: /\b(licht|erz)?engeln?s?\b/,
  sternschnuppen: /\bsternschnupp\w*|\bsternen?regen|\bmeteorschauer|\bsterne? (soll\w* )?(vom himmel )?(fall\w*|regne\w*)|\b(fallen?de[nr]?|falle (ein|der)) sterne?\b( vom himmel)?|\bregne\w* sterne\b/,
  gewitter: /\bgewitter(sturm|stuerme|n|s|wolken)?\b|\bgewittert\b|\bunwetter\w*/, tornado: /\btornados?\b|\bwirbelst(urm|uerme)\w*|\bwindhosen?\b/, hurrikan: /\bhurrikan\w*|\bhurricane\w*|\borkan\w*|\btaifun\w*|\bzyklon\w*|\bst(urm|uerme|uermen?|uermt)\b/,
  hagel: /\bhagel(n|t|e|s|sturm|schauer|koerner\w*)?\b|\bhagle\b/, heuschrecken: /\bheuschreck\w*/, waldbrand: /\bwaldbr(and|aende)\w*|\bfeuersbr(unst|uenste)\w*|\b(wald|waelder|baeume) (soll\w* )?(in flammen stehen|in flammen|brennen|brennt|brenne)\b/, erdfall: /\berdfa(ll|elle)\w*|\berdl(och|oecher)\w*|\b(boden|erde) (soll )?(sich )?(oeffne\w*|aufreiss\w*|verschling\w*)/,
  tsunami: /\btsunami\w*|\b(flut|riesen|monster)wellen?\b/, erdrutsch: /\b(erd|berg|hang)rutsch\w*|\b(berg|hang)\w* (soll )?(ab)?rutsch\w*/, klimawandel: /\bklimawandel\w*|\bklimaerwaermung|\berderwaermung/, flut: /\b(sint|sturm|spring)?flut(en)?\b|\bueberschwemm\w*|\bhochwasser|\b(meer|wasser) (soll )?(an)?steig\w*/, duerre: /\bduerre(n|zeit|periode)?\b|\btrocken(heit|zeit)\b/,
  beben: /\bbebe,? erde\b|\b(erd)?beben?s?\b|\berde (soll |muss )?(er)?(beb|zitter|wackel)\w*/, vulkan: /\bvulkan(e|s|en|ausbr\w*)?\b|\blava\w*|\b(feuer)?berg\w* (soll )?(wieder )?(feuer |lava )?(spei\w*|spuck\w*|ausbrech\w*)|\bfeuerberg/, meteor: /\bmeteor(e|en|it|its|iten|s|einschlag)?\b|\basteroid\w*|\bkomet\w* (soll )?(\w+ )?(einschl\w*|treff\w*|zerst\w*|vernicht\w*)|\bstern (falle )?auf euch/,
  seuche: /\bseuchen?\b|\bpest\b|\bplagen?\b|\bkrankheit(en)?\b|\bepidemien?\b|\bpandemien?\b|\bfieber\b|\bcholera\b|\bpocken\b|\bgrippe\b/, eiszeit: /\beiszeit(en)?\b|\bkaelte(welle|einbruch)?\b|\bfrost\b/, licht: /\b(sonnen|tages)?licht\b|\bsonnen?(schein|strahlen)?\b|\b(es )?werde (hell|tag|morgen)\b/,
  regen: /\b(land|nieder|dauer|stark|sommer|platz)?regen(s|schauer|guss|faelle)?\b|\bregne(n|t|ts)?\b|\bregnets?\b|\bregnen\b/, blitz: /\bblitz(e|es|en|t|et|schlag|schlaege)?\b|\bdonner(t|n|e|schlag|schlaege)?\b/,
  schnee: new RegExp(`${WORT.schnee.source}|\\bwinter\\b`), manna: /\b(es )?(regne\w*|schneie) (manna|brote?|essen|fische|nahrung)\b|\b(manna|brote?|nahrung|essen) (soll )?(regnen|regne|vom himmel( fallen| regnen)?)\b|\bmanna\b|\bbrote?\b|\bnahrung\b|\bspeisen?\b|\bessen\b/,
  heilung: /\bheilung\w*|\bgesundheit\b|\bgenesung\b|\bheilmittel\b|\bmedizin\b/, funke: /\b(goettliche[nr]? )?funken?\b|\berleucht\w*|\bweisheit\b|\berkenntnis\w*|\bwissen\b/, fruchtbarkeit: /\bfruchtbar\w*|\bkindersegen|\bnachwuchs\b|\bkinder\b|\bbabys?\b/,
  wandel: /\bwandel\b|\bmutation(en)?\b|\bkosmische strahlung|\bevolutionsschub/, leben: /\b(neues |frisches )?leben\b( im (meer|wasser))?/, regenwasser: /\bwasser\b/,
};
const ZUERST = [...new Set([...Object.keys(THEMEN)])];      // bei gleicher Länge gilt die Reihenfolge
const ANDERS = { regenwasser: 'regen' };
// Diese Worte stehen auch im Alltag. Sie gelten nur als Gabe, nie allein dahergesagt
const NUR_GABE = { leben: /\b(es werde|neues|frisches|im (meer|wasser)|saee\w*)\b/, regenwasser: /\bich\b|\bgib\b/, manna: /\bmanna\b|\bich\b|\bgib\b|vom himmel|\bregne/, funke: /\bfunken?\b|\bweisheit\b|erleucht|\b(schenk|geb|send|schick|bring|verleih)\w*\b/, fruchtbarkeit: /fruchtbar|kindersegen|\b(schenk|geb|send|schick|bring|wuensch)\w*\b/, garten: /paradies|garten eden|\b(ich|es|soll|entsteh\w*|lass\w*)\b/ };
const ALLTAG = { leben: /\b(lang|gut|schoen|ewig|besser|ruhig|mein|euer|eur|dein|am|ums|das|dies)\w* leben\b/, manna: /\bmir\b|\b(esst|esse|iss|teilt|gebt|backt|fuers?)\b/, funke: /\b(ihr|du|will|wollt|alles|mein|euer) wissen\b/, fruchtbarkeit: /\b(eure|deine|meine|die|unsere) kinder\b/, garten: /\b(mein|euer|eur|dein|unser|ihr|sein)\w* garten\b|\bbau\w*|\bpfleg\w*|\bpflanz\w*/, licht: /\b(bin|seid|bist|ist|sind|mein|euer|eur|dein)\b.*\b(licht|sonne)\b/ };
// Unglück, und was dagegen hilft
const UNHEIL = new Set(['seuche', 'blitz', 'duerre', 'flut', 'tsunami', 'erdrutsch', 'beben', 'vulkan', 'meteor', 'klimawandel', 'eiszeit', 'gewitter', 'tornado', 'hurrikan', 'hagel', 'heuschrecken', 'waldbrand', 'erdfall', 'finsternis', 'sonnensturm', 'lawine', 'hitzewelle', 'feuerregen', 'froschplage', 'sandsturm', 'wasserhose', 'mahlstrom', 'kugelblitz', 'blutmond', 'saurier', 'schnee', 'nebel']);
const GEGEN = { seuche: 'heilung', duerre: 'regen', waldbrand: 'regen', hitzewelle: 'regen' };
export const ENDLOS = new Set(['garten', 'quelle', 'leben', 'licht', 'regenwasser', 'heilung', 'manna', 'funke', 'ernte', 'schutz', 'engel', 'jungbrunnen']);      // daran gibt es nichts zu beenden

const FRAGE = /^ (und |aber |sagt |sag |oh |ach |na )?(wer|was|warum|wieso|weshalb|wo|wann|wie|woher|wohin|wozu|welche\w*|wessen|wem|wen|ob|habt ihr|hast du|hat (es|der|die|das)|seid ihr|bist du|wollt ihr|willst du|koennt ihr|kannst du|moegt ihr|magst du|moechtet ihr|soll ich|soll es|darf ich|regnet es|schneit es|gibt es|gab es|ist (der|die|das|es|bei)|sind (die|das)|war\w*|kennt ihr|seht ihr|fuerchtet ihr|braucht ihr|wisst ihr|glaubt ihr|hoert ihr|spuert ihr|erinnert ihr|kommt (bald|der|die|das|morgen))\b/;
const VERGANGEN = /\b(war|waren|wart|warst|hatte\w*|gab|kam|kamen|fiel|fielen|schien|brachte\w*|schickte\w*|wurde\w*|gestern|damals|frueher|neulich|vorhin|einst|letzte[nrs]? (jahr|woche|nacht|mal|winter|sommer)|gewesen|ueberstanden|ueberlebt|erinner\w*|vergess\w*)\b|\b(habe?|hast|hat|habt|haben|ist|sind|seid)\b.* (?!gegen |geben |gesund|gebe )(\w{0,6}ge\w{3,}(t|en)|ver\w{3,}(t|en)|er(lebt|halten|reicht|fahren|schaffen)|be(kommen|standen)|entsprungen)\b/;
const BEDINGT = /\b(wenn|falls|sonst|oder ich|solange|ausser ihr|bevor|sobald)\b/;
const VERNEINT = /\b(kein\w*|nicht|nie|niemals|weder|nirgends|niemand\w*|nimmer|ohne|statt|anstatt|verbiete|verboten)\b/;
const ENDE = /\b(genug|stopp\w*|stop|halt ein|haltet ein|schluss|ende|beend\w*|enden?|endet|aufhoer\w*|aufzuhoeren|hoer\w* (\w+ ){0,5}auf|weg|fort|hinweg|vorbei|vorueber\w*|verschwind\w*|verschwund\w*|vertreib\w*|verjag\w*|verscheuch\w*|verbann\w*|verzieh\w*|verfliegen|zurueck\w*|nachlass\w*|nachlaesst|laesst nach|lass\w* nach|abklingen|abzieh\w*|abflauen|weiterzieh\w*|sich leg\w*|leg\w* (sich|dich)|loesch\w*|erlosch\w*|erloesch\w*|erlisch|schmilz|schmelz\w*|tauen|taue|auftau\w*|wegtau\w*|beruhig\w*|besaenftig\w*|zaehm\w*|bezwing\w*|besieg\w*|bekaempf\w*|verhinder\w*|abwend\w*|wende .* ab|abwehr\w*|wehre .* ab|aufhalt\w*|halte .* auf|halt .* auf|anhalt\w*|halte .* an|stille?|schweig\w*|einschlafen|schlafen|schlaf|ruhen|ruhe|zur ruhe|sich auflos\w*|aufloes\w*|loese .* auf|loest .* auf|versieg\w*|nehm\w*|nimm|austrockn\w*|reicht jetzt|das reicht|reicht es|es reicht|nach hause|heim|befrei\w*|erloes\w*|ueberwind\w*|ueberwunden|abstell\w*|stell\w* .* ab|ausschalt\w*|schalt\w* .* aus)\b/;
const AUS = /\b(aus|ab)( bitte| jetzt| mal| endlich| sofort)*\s*$/, BRICHT = /\b(brich\w*|brech\w*|loese?|loest|breche)\b/;
const SCHUTZ = /\b(schutz\w*|schuetz\w*|beschuetz\w*|beschirm\w*|bewahr\w*|behuet\w*|rett\w*|verschon\w*|erspar\w*|sicher|sicherheit|geborgen|schild|verteidig\w*|abschirm\w*|schirm\w*|unbeschadet)\b/, HILFE = /\b(hilfe|helf\w*|hilf|hilft|beistand|unterstuetz\w*|troest\w*|trost|linder\w*)\b/;
const HEIL = /\b(heil(e|en|t|st)?|geheilt|gesunde\w*|gesund|kurier\w*|genes(e|en|t)|arzt|aerzte|medizin|heilkraeuter|heiltrank|heilmittel)\b/;
const IHR_SELBST = /\b(schuetzt|rettet|helft|verteidigt|bewahrt|huetet|behuetet)\b/;
const IHRWUNSCH = /\b(ihr|sie|wir|du|er|alle|viele|manche|menschen|bauern|norani|kinder) (\w+ )?(wollt\w*|wollen|will|willst|wuensch\w*|brauch\w*|bitte[tn]|hoff\w*|fleht|flehen|fuerchte\w*|lieb\w*|moegt|hass\w*|kennt|seht|habt|habe[nt]?|hasst|glaubt|denkt|sagt)\b|\b(bittet|hofft|fleht|fuerchtet|huetet|freut|erfreut|geniesst|achtet|denkt|glaubt|schaut|seht|hoert|beobachtet|lernt|liebt) (\w+ )?(auf|um|an|vor|den|die|das|ueber|euch|dem|der)\b/;
// Beugt das Wort ein anderes Satzglied, ist es nur Bezug: „gegen die Dürre“, „nach dem Regen“
const BEZUG = /\b(gegen|vor|nach|von|vom|bei|beim|wegen|trotz|ohne|ausser|statt|anstatt|seit|waehrend|durch|in|im|ins|unter|auf|am|an|ans|zu|zum|zur|neben|hinter|hinterm|zwischen|um|ums|fuer|fuers|bis|wie|als|unterm|vorm|aus|ueber|danke|dank) (?!\w+ (ein|eine|einen|einem) $)(\w+ ){0,2}$/;
const FUELL = new Set('bitte jetzt nun sofort gleich los endlich mehr viel viele ein eine einen einem eines einer der die das den dem etwas ganz so und auch heute hier dort also na gut okay ok oh ach ja hey nochmal noch einmal wieder erneut schnell himmlische goettliche euch uns ihnen allen alle lieber liebe es grosse grosser grosses grossen riesige riesiger riesiges riesigen gewaltige gewaltiger gewaltiges gewaltigen starke starker starkes starken heftige heftiger heftiges heftigen maechtige maechtiger maechtigen schwere schwerer schweres schweren kleine kleiner kleines kleinen sanfte sanfter sanften warmer warme warmen heilige heiliger heiligen neue neues neuer neuen dichte dichter dichten leuchtende leuchtender bunte bunter tiefer schlimme schlimmer schlimmen furchtbare furchtbarer furchtbares schreckliche schrecklicher schreckliches frischer frisches frische richtig richtige richtiger richtiges leichter leichte ordentlich kraeftiger kraeftige kraeftigen mal schoen genau bald her bisschen bissel paar hau rein nen mal land insel zweiter zweite zweites zweiten dritter dritte drittes weiterer weitere weiteres bitteschoen lang langer lange mein willen wort befehl leute menschen kinder freunde volk sein'.split(' '));
const WOHIN = /\b(ueber|auf|fuer|in|an) (euch|uns|alle|allen|die|das|den|dem|der|diese|dieses|ihre?)( (ganze|ganzen|ganzes|weite|trockene|trockenen|eure|euren|duerren))?( (insel|land|dorf|stadt|doerfer|staedte|welt|erde|volk|voelker|menschen|felder|aecker|berge|berg|himmel|kueste|wald|strand|meer|suender|unglaeubigen|\w+i|\w+or))?\b|\bvom himmel\b|\bam himmel\b/g;
const GIB = '(schick|send|bring|geb|schenk|lass|ruf|beschwoer|erschaff|schaff|mach|will|moecht|wuensch|befehl|gebiet|werf|wirf|schleuder|entfessel|entfessl|erweck|oeffn|zuend|hol|verhaeng|segn|straf|bestraf|schlag|verfluch|spend|verteil|streu|giess|loes|erzeug|entfach|zauber|verursach|start|verordn|befoerder|beschenk|begluek|beglueck|ueberschuett|ueberraeum|ueberzieh|saee|schenkt|verleih|zeig|sorg|schuett|hetz|jag|versprech|mal|weck|linder|still|naehr|saettig|fuetter)\\w*';
const GABE = new RegExp(`\\bich (werde|wuerde|will|kann|moechte|wollte)\\b.*\\b(schick|send|bring|geb|mach|lass|schenk)en\\b|\\bich (\\w+ ){0,2}?${GIB}\\b|\\b${GIB} ich\\b`), HABE_FUER = /\bich hab\w* (hier )?(\w+ ){0,3}fuer (euch|dich|alle)\b|\b(hier|da) (ist|sind|kommt|kommen|habt ihr|hast du|nehmt)\b|\bnehmt\b.*\bhin\b/;
const ESWERDE = /\b(es werden?|werde|es soll|es sollen|soll es|es moege|moege es|moegen?|es komme\w*|komme|es falle\w*|falle|es gebe|es sei|es erscheine|erscheine|es beginne|beginne|es entstehe|entstehe|lass\w* es|dass es|das es|mach\w* dass|herrsche|es herrsche|geschehe|brechen? .* (herein|aus|los))\b/;
const SOLL = /\b(soll\w*|moege\w*|lass|lasst|lasse|muss|muessen|werden?|wird)\b/, BEGINN = /\b(komm\w*|fall\w*|ausbrech\w*|tob\w*|entspring\w*|beginn\w*|wuet\w*|erschein\w*|weh\w*|zieh\w*|leucht\w*|regnen|einschlag\w*|treff\w*|entsteh\w*|sprudel\w*|geben|aufzieh\w*|losgeh\w*|losbrech\w*|start\w*|niedergeh\w*|herab\w*|herunter\w*|herein\w*|hereinbrech\w*|heimsuch\w*|scheinen?|strahl\w*|tanz\w*|flieg\w*|aufgeh\w*|am himmel|stehen|stroem\w*|fliess\w*|roll\w*|rutsch\w*|speien|lodern|brennen|quak\w*|huepf\w*|schweb\w*|ueberroll\w*|ueberschwemm\w*|verschling\w*|vernicht\w*|zerstoer\w*|aufsteig\w*|steig\w*|wachsen|einsetz\w*|sinken|senken|bebt|wackeln|ueber euch|auf euch|euch holen|aufwirbel\w*|drehen|oeffnen|herrschen|liegen|bluehen|erbluehen|leben|auferstehen|erwachen|zurueckk\w*|auftun|bilden|faerben|bedeck\w*|\w*huell\w*)\b/;
const VERB = /^(regne\w*|regnet|regnen|schnei\w*|blitzen|blitzt|donnern|donnert|hageln|hagelt|hagle|gewittert|gewittern|beben|bebe|stuermen|stuermt|erleucht\w*|verjueng\w*|ueberschwemm(e|t|en))$/;
const RUFE = /\b(komm|komme|fall|falle|fallt|brich|schlag|schlage|schlagt|beb|bebe|weh|wehe|tob|tobe|wuete|leuchte|leuchtet|scheine|schein|strahle|erscheine|steig|steige|fliess|fliesse|sprudle|sprudele|spei|speie|erwache|erhebe|rolle|zieh|ziehe|tanze|bluehe|dreh)\b|\b(kommt|erscheint|zieht|tanzt|fliegt|blueht)\b.*THEMA/, RUFREST = /\b(komm|komme|kommt|fall|falle|fallt|brich|schlag|schlage|schlagt|beb|bebe|weh|wehe|tob|tobe|wuete|leuchtet?|scheine?|strahle|erscheinet?|erscheint|steige?|fliesse?|sprudle|sprudele|speie?|erwache|erhebe|rolle|ziehe?|zieht|tanzt|tanze|fliegt|bluehe|blueht|drehe?|aus|ein|herab|herunter|hinab|nieder|herbei|hervor|auf|los|dich|feuer|zu|her|sie|ihn|doch)\b/g;
const GIBT = /\b(schick|schicke|schickt|sende|sendet|bring|bringe|bringt|gib|mach|mache|macht|hol|hole|holt|ruf|rufe|ruft|zeig|zeige|zeigt|erzeuge?|spende|lass|lasst|lasse|starte?|schenke?|zauber\w*)\b/, GIBTREST = /\b(schicke?t?|sendet?|bringe?t?|gib|mache?t?|hole?t?|rufe?t?|zeige?t?|erzeuge?|spende|lass|lasst|lasse|starte?|schenke?|zauber\w*|es|dass|das|an|los|ihm|ihr|dem|den|mir|kommen|fallen|scheinen|aus|runter|herunter|herab|herbei|her|entstehen|beginnen|ausbrechen|losgehen|einschlagen|regnen|toben|doch|nieder)\b/g;
const BEKOMMT = /\bihr (jetzt |nun |gleich )?(bekommt|kriegt|erhaltet)\b|\b(ihr|du) (sollt|sollst|werdet|wirst|bekommt|kriegt|duerft|erhaltet)\b.*\b(haben|bekommen|kriegen|sehen|erleben|spueren|erhalten|bekommt|kriegt|erhaltet)\b|\b(sollt|bekommt|kriegt|werdet) ihr\b.*\b(haben|bekommen|kriegen|bekommt|kriegt)\b/;
const STRAFE = /\b(verflucht|gestraft|bestraft|gesegnet|beschenkt) .*\bmit\b|\bzur strafe\b/;
const KOMMT = /\b(komm\w*|brich\w*|brech\w*|fall\w*|fael\w*|rollt?|faehrt|fahre\w*|geht?) .*\b(ueber|auf) (euch|die \w+|das \w+)\b/;

// ---------- Tippfehler ----------
const WORTSCHATZ = 'gewitter tornado vulkan vulkanausbruch erdbeben meteorit meteor regenbogen nordlicht nordlichter polarlicht heuschrecken ueberschwemmung tsunami lawine hurrikan hagel hagelsturm sandsturm duerre seuche nebel blitz blitze schnee schneien schneit regnen regnet regen regne geysir wasserhose mahlstrom kugelblitz komet kometen engel heilung fruchtbarkeit finsternis sonnenfinsternis sonnensturm eiszeit manna sternschnuppen jungbrunnen gluehwuermchen dinosaurier erdrutsch waldbrand klimawandel paradies prophet propheten hitzewelle froschplage goldregen feuerregen blutmond mitternachtssonne hurricane schicke schicken schick schenke schutzengel gewittersturm flutwelle wirbelsturm nebensonnen krankheit quelle'.split(' ');
// Echte Wörter, die nur einen Buchstaben entfernt sind
const ECHT = new Set('legen regel regeln segen degen gegen wegen reden rege regt reges renne regal hegen pegel kegel nagel vogel hegel hasel nabel hebel nebeln blatt blick blicke sitz witz witze blitzt schnell schnecke scheue schreien schneiden schneide schneidet schneider schreit enkel angel engen enge enger kommt komm komme kommen komment suche suchen mann mannes mannen wanne kanne teilung heizung haltung welle welen qualle quelle quellen beben leben geben beten schmied kranken krank kranke vulkane meteore regens regnet regen regne hagelt lawinen eben weben heben neben proben gelegen gesegen seufze seuchen tagel hafen ernte erde engels engeln prophezeit nager lager segne segnet segnen begegne regner regelt regele dorf euch nebels schoene schone schon sehne schnell sonne'.split(' '));
function abstand(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return 9; let v2 = null, v = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) { n[j] = Math.min(v[j] + 1, n[j - 1] + 1, v[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) n[j] = Math.min(n[j], v2[j - 2] + 1); } v2 = v; v = n; }
  return v[b.length];
}
function naechstes(w, mehr = 0) { let best = null, bd = 9; for (const k of WORTSCHATZ) { const m = (Math.max(w.length, k.length) >= 9 ? 2 : 1) + mehr, d = abstand(w, k, m); if (d <= m && d < bd) { bd = d; best = k; } } return best && bd > 0 ? best : null; }
const bekannt = (w) => ECHT.has(w) || FUELL.has(w) || WORTSCHATZ.includes(w) || ZUERST.some((k) => THEMEN[k].test(` ${w} `));
export function berichtige(t) { return t.replace(/\b[a-z]{4,}\b/g, (w) => (bekannt(w) ? w : naechstes(w) || w)).replace(/\b(a)?(ue|u)ber ?schwemung\w*/g, 'ueberschwemmung'); }

// ---------- Lesen ----------
function themen(c) {
  const l = []; for (const typ of ZUERST) { const m = c.match(THEMEN[typ]); if (!m) continue; const a = m.index, e = a + m[0].length; if (ALLTAG[typ]?.test(c) || NUR_GABE[typ] && !NUR_GABE[typ].test(c)) continue; l.push({ typ, a, e }); }
  return l.filter((p) => !l.some((q) => q !== p && q.a < p.e && p.a < q.e && (q.e - q.a > p.e - p.a || q.e - q.a === p.e - p.a && l.indexOf(q) < l.indexOf(p)))).sort((p, q) => p.a - q.a);
}
const istBezug = (c, q) => { const vor = c.slice(0, q.a), wort = c.slice(q.a, q.e); return !(/ zu $/.test(vor) && /en$/.test(wort)) && !(VERB.test(wort) && !/\b(vom|beim|zum|am|fuers) $/.test(vor)) && BEZUG.test(vor.replace(/\b(brich|brecht|zieh\w*|geh|wach|steig\w*|tu|komm|fall) (aus|auf|an|los|herab)\b/g, '')) && !/\b(strafe|segne|schlage|ueberschuette|beschenke|ueberrasche|ueberziehe) .*$/.test(vor); };
const ohne = (s, ...weg) => { for (const r of weg) s = s.replace(r, ' '); return s.split(/\s+/).filter((w) => w && w !== 'THEMA' && w !== 'ANDERS' && !FUELL.has(w)); };
// Ein Satzteil. Liefert { tat } oder { ende } oder null
function lies(c, frage) {
  const l = themen(c); if (!l.length) {      // ohne Stichwort: „Ich mache euch gesund“, „Ich beschütze euch“
    if (frage || VERNEINT.test(c) || VERGANGEN.test(c)) return null;
    if (/^ heile? /.test(c)) return { tat: 'heilung' };
    if (HEIL.test(c) && /\b(ich|seid|werdet|soll\w*|moege\w*|wird|werden)\b/.test(c) && !/\b(sagt|arzt|aerzte)\b.*\bsoll/.test(c)) return { tat: 'heilung' };
    if (/\bschutz\b/.test(c) && (GABE.test(c) || ohne(c, WOHIN, /\bschutz\b/).length === 0)) return { tat: 'schutz' };
    if (/\bich\b/.test(c) && /\b(beschuetze|schuetze|beschirme|behuete|bewahre)\b/.test(c) && /\b(euch|dich|alle|sie|mein volk)\b/.test(c)) return { tat: 'schutz' };
    if (/\bich\b.*\bschuetzende\w* (hand|haende)\b/.test(c)) return { tat: 'schutz' };
    if (/\bich\b/.test(c) && /\b(hunger|hungersnot)\b/.test(c) && (ENDE.test(c) || HILFE.test(c) || /\bstill\w*/.test(c))) return { tat: 'manna' };
    if (/\b(werdet (alle )?krank|ihr sollt (alle )?krank werden|ich mache euch (alle )?krank)\b/.test(c)) return { tat: 'seuche' };
    return null;
  }
  if (frage) return { bezug: l[0].typ };
  let erstes = null; const gegenstand = GABE.test(c) && l.find((q) => !istBezug(c, q));
  for (const q of l) {
    const typ = ANDERS[q.typ] || q.typ, vor = c.slice(0, q.a), wort = c.slice(q.a, q.e), bezug = istBezug(c, q);
    let m = `${vor}THEMA${c.slice(q.e)}`; for (const o of l) if (o !== q && o.a > q.a) { const i = m.lastIndexOf(c.slice(o.a, o.e)); if (i > 0) m = `${m.slice(0, i)}ANDERS${m.slice(i + o.e - o.a)}`; } else if (o !== q) m = m.replace(c.slice(o.a, o.e), 'ANDERS'); m = m.replace(THEMEN[q.typ], 'ANDERS').replace(/THEMA(.*) (statt|anstatt) .*$/, 'THEMA$1 ').replace(/\b(statt|anstatt) (\w+ )?ANDERS/, '');
    if (/\b(bring|hol|kehr|komm|gib|geb|ruf)\w*\b.*\bzurueck/.test(m) && typ !== 'seuche') m = m.replace(/\bzurueck\w*/, ''); const verb = VERB.test(wort);
    const ich = /\bich\b|\bmein\w*\b/.test(m), gabe = GABE.test(m), willen = ich || SOLL.test(m) || /\bwerdet\b/.test(m), wunder = /\bich (\w+ )?(schick|send|bring|geb|schenk)/.test(m) && !bezug && !/\b(fort|weg|hinweg|nach hause|heim|zurueck\w*|ein ende)\b/.test(m);
    erstes ||= { bezug: typ };
    if (VERGANGEN.test(m)) continue;
    // Relativsatz nach der Gabe: „Ich schicke euch einen Regen, der nie aufhört“
    if (gabe && !bezug) m = m.replace(/THEMA (der|die|das|wie|damit|bis|weil) .*$/, 'THEMA ');
    // Metaphern: „eine Flut von Geschenken“
    if (/^ (von|voller|aus|an) (?!feuer|eis|himmel|gold|schnee|wasser|oben|sternen|manna|dem|den|der|uns|euch|mir|sand|staub|licht|bitte|jetzt|sofort|mal|endlich)\w+/.test(c.slice(q.e)) && !/^ (von|aus) (mir|euch)/.test(c.slice(q.e))) continue;
    const kurz = ohne(m, WOHIN).length === 0;
    if (bezug && gegenstand) continue;
    if (UNHEIL.has(typ) && (typ === 'seuche' || bezug) && HEIL.test(m) && !VERNEINT.test(m) && (willen || kurz)) return { tat: 'heilung' };
    if (UNHEIL.has(typ) && (SCHUTZ.test(m) || HILFE.test(m)) && (bezug || SCHUTZ.test(m)) && !(gabe && !bezug)) { if (IHR_SELBST.test(m) && !willen) continue; if (VERNEINT.test(m) && !/\bverschon/.test(m)) continue; if (!willen && ohne(m, WOHIN, SCHUTZ, HILFE, BEZUG, /\b(gegen|vor|nach|bei|beim|vorm)\b/).length) continue; return { tat: GEGEN[typ] && (HILFE.test(m) || typ !== 'waldbrand') ? GEGEN[typ] : /\bnach (\w+ )?THEMA/.test(m) ? 'heilung' : 'schutz' }; }
    const nein = VERNEINT.test(m), aus = AUS.test(m) && !BRICHT.test(m), ende = ENDE.test(m) && !wunder || aus;
    if (nein || ende) {
      if (/\b(angst|furcht|fuercht\w*|sorg\w*)\b/.test(m) || /\bohne (\w+ )?$/.test(vor) || bezug && !ende || IHRWUNSCH.test(m) && !ich && !/\bhoer\w* auf\b/.test(m)) { if (!(gabe && /\bohne\b/.test(m.slice(m.indexOf('THEMA'))))) continue; }
      else if (nein && /\b(nie|niemals|nicht|kein\w*) (\w+ )?(end|aufhoer|verschwind)\w*/.test(m) || /\b(noch )?nicht genug\b/.test(m)) { /* „Regen, der niemals endet“ ist ein Wunsch nach mehr */ if (!gabe && !SOLL.test(m)) continue; }
      else if (nein && !ende && (gabe || /\bversprech\w*/.test(m))) continue;      // „Ich schicke euch keine Flut“ ist ein Versprechen
      else if (bezug && !/\b(genug|schluss|stopp|weg|fort|ende|hoer\w*|befrei\w*|erloes\w*|nehm\w*|bewahr\w*)\b/.test(m)) continue;
      else { if (typ === 'seuche' && ende && !nein && !/\b(genug|schlaf\w*)\b/.test(m) || typ === 'seuche' && /\bnehm/.test(m)) return { tat: 'heilung' }; if (typ === 'licht' || ENDLOS.has(typ)) continue; return { ende: typ }; }
    }
    if (bezug) continue;
    if (/\bmir\b/.test(m) && !/\b(zeig\w*|wuensch\w*|von mir|mit mir)\b/.test(m)) continue;      // „Bringt mir …“ verlangt eine Gabe von den Menschen
    if (IHRWUNSCH.test(m) && !ich && !BEKOMMT.test(m) && !/\b(hier|da) habt ihr\b/.test(m)) continue;
    if ((verb || / /.test(wort)) && /\bich $/.test(vor) && /^\w+e\b/.test(wort) || typ === 'licht' && /THEMA an $/.test(m) || /^ ?(seid|werdet) .*THEMA/.test(m) && typ === 'fruchtbarkeit') return { tat: typ };
    if (kurz && !/\b(der|die|das|den|dem)\b.*THEMA (ist|sind)/.test(m)) return { tat: typ };
    if (verb && wort.endsWith('t') && /\bes\b/.test(m) && !/\b(dass?|bis) es\b/.test(m)) continue;      // „Es regnet bei euch schön“ stellt nur fest
    if (gabe || HABE_FUER.test(m) && ohne(m, WOHIN, /\b(hier|da|ist|sind|kommt|kommen|habt|ihr|hast|du|nehmt|hin|ich|habe?|euer|eure|euren|euch|dich|fuer)\b/g).length < 2) { if (/\b(mein|meine|meinen|eure?n?|deine?n?) (\w+ )?THEMA/.test(m) && /\bzeig/.test(m)) continue; if (/\bich (will|moechte|wuensche)\b/.test(m) && /\b(sehen|wissen|verstehen|reden|sprechen|hoeren|lernen)\b/.test(m)) continue; if (/\b(macht|mache) .*(sorgen|gedanken)|\bversprech/.test(m) && UNHEIL.has(typ)) continue; return { tat: typ }; }
    if (BEKOMMT.test(m) || STRAFE.test(m) || KOMMT.test(m)) return { tat: typ };
    if (ESWERDE.test(m) && (verb || BEGINN.test(m) || ohne(m, WOHIN, ESWERDE, /\b(es|soll\w*|geben|moege\w*|das|dass)\b/g).length < 2)) return { tat: typ };
    if (SOLL.test(m) && (verb || BEGINN.test(m))) return { tat: typ };
    if (RUFE.test(m) && ohne(m, WOHIN, RUFREST).length === 0) return { tat: typ };
    if (GIBT.test(m) && !/THEMA (bringt|macht|zeigt|holt|lasst)\b/.test(m) && !(typ === 'manna' && /\bgebt\b/.test(m)) && ohne(m, WOHIN, GIBTREST).length <= (UNHEIL.has(typ) && !/^(schnee|nebel)$/.test(typ) ? 0 : /\b(die|das|der|den) (\w+ )?THEMA/.test(m) && /\bmach/.test(m) ? 0 : 1)) return { tat: typ };
    if (/\b(schaut|seht|siehe|sieh)\b/.test(m) && ohne(m, WOHIN, /\b(schaut|seht|siehe|sieh|an|her|da)\b/g).length === 0 && /\b(ein|eine|einen) (\w+ )?THEMA/.test(m)) return { tat: typ };
  }
  return erstes;
}
// t: geglätteter Text mit Satzzeichen. Liefert { tat, ende: […], frage } – tat und ende schließen sich nicht aus: „Genug Regen, es werde Licht!“
export function liesWorte(roh) {
  const t = berichtige(roh.replace(/[!.] /g, (m) => `${m} `).replace(/, ?dass? /g, ' dass ').replace(/\b(verspreche|schwoere|gelobe)( euch| dir)?,/g, '$1$2').replace(/\bdas es\b/g, 'dass es')), e = { tat: null, ende: [], text: t };
  let zuletzt = null;
  for (const satz of t.match(/[^.!?]+[.!?]*/g) || []) {
    const frage = satz.includes('?') || FRAGE.test(` ${satz.trim()} `); if (BEDINGT.test(satz)) continue;
    // Anrufe gehören zum Nachbarn: „Regen, hör auf!“, „Teile dich, Meer!“
    let teile = satz.replace(/[.!?]/g, '').split(/,| sondern | aber | denn | doch /).map((s) => ` ${s.trim()} `).filter((s) => s.trim());
    for (let i = 0; i < teile.length - 1; i++) { const a = themen(teile[i]), b = themen(teile[i + 1]), nackt = (s, q) => q.length === 1 && ohne(`${s.slice(0, q[0].a)} THEMA ${s.slice(q[0].e)}`).length === 0; if (a.length && !b.length && nackt(teile[i], a) && !FRAGE.test(teile[i + 1]) || !a.length && !b.length && themen(`${teile[i]}${teile[i + 1].trim()} `).length || !a.length && b.length && nackt(teile[i + 1], b) && !/\b(du|ihr) \w+t\b/.test(teile[i]) && themen(`${teile[i]}${teile[i + 1]}`).length) { teile.splice(i, 2, `${teile[i].trimEnd()} ${teile[i + 1].trim()} `.replace(/^(?! )/, ' ')); i--; } }
    for (const c of teile) {
      let r = lies(c, frage); const vor = zuletzt; if (r?.bezug) zuletzt = r.bezug; else if (r?.tat) zuletzt = r.tat;
      // „Ihr wollt Regen? Da habt ihr ihn!“, „Regen! Hör auf!“
      if (!r && vor && !frage) { if (/\b(ich (schicke|sende|bringe|gebe|schenke|lasse|mache) (euch )?(ihn|sie|es|einen|welchen|welche)|(da|hier) habt ihr (ihn|sie|es)|(den|die|das|ihn|sie|es) (sollt|bekommt|kriegt) ihr|so sei es|es sei)\b/.test(c) && !VERNEINT.test(c)) r = { tat: vor }; else if (ENDE.test(c) && ohne(c, ENDE, AUS, /\b(hoer|hoert|damit|jetzt|auf|es|halt|das|reicht|schluss|zieh\w*|ab|dich|er|sie|soll|ist)\b/g).length === 0 && e.tat === vor) { e.tat = null; r = { ende: vor }; } }
      if (r?.tat && !e.tat) e.tat = r.tat; if (r?.ende && !e.ende.includes(r.ende)) e.ende.push(r.ende);
    }
  }
  if (!e.tat && !e.ende.length && !zuletzt && !/\?/.test(t)) { const w = t.replace(/[^a-z ]/g, ' ').split(/\s+/).filter(Boolean); if (w.length <= 3 || GABE.test(t)) for (const k of w) if (k.length >= 5 && !bekannt(k)) { const n = naechstes(k, 1); if (n && n.length >= 6) { e.meint = n; break; } } }
  return e;
}
