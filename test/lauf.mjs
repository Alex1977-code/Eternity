// Messlauf ohne Grafik: node test/lauf.mjs [Startwerte] [Takte] [Ausgabe alle n Takte]
import { Simulation, ZEITALTER } from '../public/sim/simulation.js';

const saaten = (process.argv[2] || '1,2,3').split(',').map(Number), takte = +(process.argv[3] || 26000), laut = +process.argv[4] || 0;
const mittel = (l, f) => (l.length ? (l.reduce((a, w) => a + f(w), 0) / l.length).toFixed(2) : '–');
const arten = (sim) => `${sim.arten.filter((a) => !a.bis).length}/${sim.arten.length}`;
for (const s of saaten) {
  const sim = new Simulation(s), t0 = performance.now(), wann = {};
  let z = 0;
  for (let i = 0; i < takte; i++) {
    sim.schritt();
    if (sim.hoechstes > z) { z = sim.hoechstes; wann[ZEITALTER[z]] = i; }
    if (laut && i % laut === 0) {
      const m = [0, 1, 2, 3, 4, 5, 6, 7].map((g) => (sim.wesen.reduce((a, w) => a + w.gene[g], 0) / (sim.wesen.length || 1)).toFixed(2));
      const voelker = sim.voelker.map((v) => `${v.name}:${v.pop}/${v.raum} W${v.wissen | 0} G${v.glaube.toFixed(2)} S${v.stimmung.toFixed(2)} N${v.nahrung | 0} T${v.taten.join(',')}${v.imKrieg ? ' KRIEG' : ''}`).join(' | ');
      console.log(i, 'n', sim.wesen.length, 'M', sim.menschen, 'O2', sim.sauerstoff.toFixed(2), 'Gene', m.join(' '), 'F', sim.formen.join('/'), 'Arten', arten(sim), 'Reflex', mittel(sim.wesen, (w) => w.refl), voelker);
    }
  }
  console.log(`Saat ${s}: ${((performance.now() - t0) / takte).toFixed(3)} ms/Takt`, JSON.stringify(wann), 'Ende:', ZEITALTER[sim.zeitalter], 'Einwohner', sim.einwohner, 'Ausbreitung', sim.ausbreitung.toFixed(2), sim.vollendet?.name || '', sim.vollendet?.takt || '', JSON.stringify(sim.zaehler.ursachen));
  // refl: 1 = Flucht ganz aus dem angeborenen Reflex, 0 = ganz aus dem eigenen Netz
  const { Säugetiere: von, Urmenschen: bis } = wann;
  console.log(`  Arten lebend/gesamt ${arten(sim)}, Säugetierzeit ${von === undefined ? 'nie erreicht' : bis === undefined ? `seit ${takte - 1 - von} Takten` : `${bis - von} Takte`}, Reflex refl ${mittel(sim.wesen, (w) => w.refl)} (Menschen ${mittel(sim.wesen.filter((w) => w.volk >= 0), (w) => w.refl)}, Tiere ${mittel(sim.wesen.filter((w) => w.volk < 0), (w) => w.refl)}), Erwachen ${sim.geist?.wach ? `bei Takt ${sim.geist.wach}, ${sim.geist.wach - sim.vollendet.takt} nach der Vollendung` : 'noch nicht'}`);
}
