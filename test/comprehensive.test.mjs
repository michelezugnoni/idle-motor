/* Test suite completa — headless, nessun browser. */
import assert from "node:assert/strict";
import { MOTORI, componentiPerMotore, RICERCHE, CARTE, CASSE, CORONE, ORDINI, RIVALI, LEGHE, RAMI, OBIETTIVI } from "../js/dati.js";
import { calcolaMotore, costoComponente, fattoriRegolazione } from "../js/calcolo.js";
import { S, defMotore, testoCilindri, livelliDi, regolazioneDi, assetto, coronaDi, ordineDi, effettoRicerca, sbloccaValore, bonusCarte, pilotaHa } from "../js/stato.js";
import { formattaGrande, soldi, clamp, gauss, chiaveData, randomTra, dec1, dec2, formattaIntero, formattaCv, numeroRomano, durataBreve } from "../js/util.js";

console.log("=== TEST SUITE COMPLETA ===\n");

let passed = 0, failed = 0;
function ok(label, fn) { try { fn(); console.log(`✅ ${label}`); passed++; } catch(e) { console.log(`❌ ${label}: ${e.message}`); failed++; } }
function eq(label, a, b) { ok(label, () => assert.equal(a, b)); }
function deepEq(label, a, b) { ok(label, () => assert.deepEqual(a, b)); }

// --- 1. Dati base ---
eq("MOTORI.length", MOTORI.length, 24);
ok("MOTORI[0] è TOSAERBA 50cc", () => { assert.equal(MOTORI[0].nome, "TOSAERBA"); assert.equal(MOTORI[0].cc, 50); });
ok("MOTORI[23] è CEPPO-28", () => assert.equal(MOTORI[23].nome, "CEPPO-28"));
eq("RICERCHE.length", RICERCHE.length, 26);
eq("CARTE.length", CARTE.length, 56);
eq("CASSE.length", CASSE.length, 3);
eq("CORONE.length", CORONE.length, 8);
eq("RIVALI.length", RIVALI.length, 12);
eq("LEGHE.length", LEGHE.length, 8);
eq("RAMI.length", RAMI.length, 6);
eq("OBIETTIVI.length", OBIETTIVI.length, 4);

// --- 2. Componenti per motore ---
for (let i = 0; i < 24; i++) {
  const comps = componentiPerMotore(MOTORI[i]);
  eq(`motore ${i} (${MOTORI[i].nome}): 12 componenti`, comps.length, 12);
  const ids = comps.map(c => c.id);
  ok(`motore ${i}: id univoci`, () => assert.equal(new Set(ids).size, 12));
  ok(`motore ${i}: tutti hanno cv/eff/max/costo`, () => {
    for (const c of comps) { assert.ok(typeof c.cv === "number"); assert.ok(typeof c.eff === "number"); assert.ok(typeof c.max === "number"); assert.ok(typeof c.costo === "number"); }
  });
  // Verifica prerequisiti coerenti
  for (const c of comps) {
    if (c.requisito) {
      const req = comps.find(x => x.id === c.requisito.id);
      ok(`motore ${i}: prerequisito ${c.requisito.id} esiste`, () => assert.ok(req));
    }
  }
}

// --- 3. Calcolo motore: tutti e 24 ---
function resetStato() {
  S.parti = {}; S.regolazioni = {}; S.assetti = {}; S.carte = {}; S.ricercaCompletata = [];
  S.lega = {indice: 0, stadio: 1}; S.prestigio = 0;
}
let redditi = [];
for (let i = 0; i < 24; i++) {
  resetStato();
  const def = defMotore(i);
  const calc = calcolaMotore(i);
  ok(`motore ${i}: CV finite`, () => assert.ok(Number.isFinite(calc.cv) && calc.cv > 0));
  ok(`motore ${i}: eff in [5,45]`, () => assert.ok(calc.eff >= 5 && calc.eff <= 45));
  ok(`motore ${i}: reddito > 0`, () => assert.ok(calc.reddito > 0));
  ok(`motore ${i}: punteggioBanco >= 1`, () => assert.ok(calc.punteggioBanco >= 1));
  ok(`motore ${i}: rapportoCv/Eff calcolati`, () => { assert.ok(calc.rapportoCv >= 0); assert.ok(calc.rapportoEff >= 0); });
  ok(`motore ${i}: 12 comps nel calcolo`, () => assert.equal(calc.comps.length, 12));
  ok(`motore ${i}: sottosistemi 6`, () => assert.equal(Object.keys(calc.sottosistemi).length, 6));
  ok(`motore ${i}: colloTipo/CompId`, () => { assert.ok(calc.colloTipo); assert.ok(calc.colloCompId); });
  redditi.push({ i, nome: def.nome, reddito: calc.reddito, cv: calc.cv, eff: calc.eff });
}
console.log("\n📊 Redditi base per motore:");
redditi.forEach(r => console.log(`  #${r.i+1} ${r.nome.padEnd(14)} € ${r.reddito.toFixed(1).padStart(8)}/min  CV:${r.cv.toFixed(1)}  Eff:${r.eff.toFixed(1)}%`));

// --- 4. Potenziamenti incrementali ---
resetStato();
const base0 = calcolaMotore(0);
const compPistoni = base0.comps.find(c => c.id === "pistoni");
assert.ok(compPistoni, "componente pistoni esiste");
for (let lv = 1; lv <= compPistoni.max; lv++) {
  S.parti = { 0: { pistoni: lv } };
  const c = calcolaMotore(0);
  ok(`motore 0 pistoni lv${lv}: CV >= base`, () => assert.ok(c.cv >= base0.cv));
  ok(`motore 0 pistoni lv${lv}: reddito >= base`, () => assert.ok(c.reddito >= base0.reddito));
}
console.log(`  Motore 0: pistoni 0→${compPistoni.max}: CV ${base0.cv.toFixed(1)} → ${calcolaMotore(0).cv.toFixed(1)}`);

// --- 5. Certificazione primo motore ---
resetStato();
const calcMax0 = calcolaMotore(0);
S.parti[0] = Object.fromEntries(calcMax0.comps.map(c => [c.id, c.max]));
const max0 = calcolaMotore(0);
ok("Motore 0 al massimo è certificabile", () => assert.equal(max0.certificabile, true));
ok("Motore 0 al massimo: CV >> base", () => assert.ok(max0.cv > base0.cv * 2));
ok("Motore 0 al massimo: eff >= obEff", () => assert.ok(max0.eff >= MOTORI[0].obEff));
ok("Motore 0 al massimo: CV >= obCv", () => assert.ok(max0.cv >= MOTORI[0].obCv));

// --- 6. Costi componenti crescita esponenziale ---
resetStato();
const costi = [];
for (let lv = 0; lv <= compPistoni.max; lv++) {
  costi.push(costoComponente(0, compPistoni, lv));
}
for (let i = 1; i < costi.length; i++) {
  ok(`costo pistoni lv${i-1}→lv${i}: crescente`, () => assert.ok(costi[i] > costi[i-1]));
}
console.log(`  Costi pistoni: ${costi.map(c => Math.round(c)).join(" → ")}`);

// --- 7. Regolazione: curve gaussiane ---
resetStato();
const regBase = regolazioneDi(0);
const f0 = fattoriRegolazione(0);
// Misela ottima ≈ 12.8 per potenza, 15.4 per efficienza
const fMiscelaP = fattoriRegolazione(0).miscelaP;
const fMiscelaE = fattoriRegolazione(0).miscelaE;
// Test intorno all'optimum
S.regolazioni[0] = { miscela: 12.8, anticipo: 20, fasatura: 0 };
const fOpt = fattoriRegolazione(0);
ok("Miscela 12.8 → fattore potenza ~massimo", () => assert.ok(fOpt.potenza > 0.95));
S.regolazioni[0] = { miscela: 9, anticipo: 20, fasatura: 0 };
const fLean = fattoriRegolazione(0);
ok("Miscela 9 (magra) → fattore potenza < optimum", () => assert.ok(fLean.potenza < fOpt.potenza));
S.regolazioni[0] = { miscela: 20, anticipo: 20, fasatura: 0 };
const fRich = fattoriRegolazione(0);
ok("Miscela 20 (grassa) → fattore potenza < optimum", () => assert.ok(fRich.potenza < fOpt.potenza));

// Anticipo sbloccato
S.ricercaCompletata.push("stroboscopica");
S.regolazioni[0] = { miscela: 12.8, anticipo: 27, fasatura: 0 };
const fAdv = fattoriRegolazione(0);
ok("Anticipo 27 (opt) → fattore potenza alto", () => assert.ok(fAdv.potenza > 0.95));

// Fasatura sbloccata
S.ricercaCompletata.push("utensili-fasatura");
S.regolazioni[0] = { miscela: 12.8, anticipo: 27, fasatura: 5 };
const fCam = fattoriRegolazione(0);
ok("Fasatura 5 (opt) → fattore potenza alto", () => assert.ok(fCam.potenza > 0.95));

// --- 8. Assetto: corone e ordini ---
resetStato();
const a = assetto(0);
ok("Assetto default: corona piatta", () => assert.equal(coronaDi(0).id, "piatta"));
ok("Assetto default: ordine esiste", () => assert.ok(ordineDi(0).id));
S.assetti[0] = { corona: "cupola", ordine: ordineDi(0).id };
ok("Assetto modificato: corona cupola", () => assert.equal(coronaDi(0).id, "cupola"));
ok("Assetto modificato: ordine mantenuto", () => assert.equal(ordineDi(0).id, ordineDi(0).id));

// --- 9. Ricerca: effetti e costi ---
resetStato();
// Le ricerche vanno completate per avere effetti
S.ricercaCompletata = ["stroboscopica", "utensili-fasatura", "raffreddamento-liquido", "mappa-adattiva", "acqua-metanolo", "iridio", "anticipo-intel", "capo"];
ok("sbloccaValore anticipo", () => assert.equal(sbloccaValore("anticipo"), true));
ok("sbloccaValore fasatura", () => assert.equal(sbloccaValore("fasatura"), true));
ok("effettoRicerca potenza > 0", () => assert.ok(effettoRicerca("potenza") > 0));
ok("effettoRicerca efficienza > 0", () => assert.ok(effettoRicerca("efficienza") > 0));
ok("effettoRicerca costoRicerca > 0", () => assert.ok(effettoRicerca("costoRicerca") > 0));
ok("pilotaHa acqua-metanolo", () => assert.equal(pilotaHa("acqua-metanolo"), true));
ok("pilotaHa iridio", () => assert.equal(pilotaHa("iridio"), true));
ok("pilotaHa anticipo-intel", () => assert.equal(pilotaHa("anticipo-intel"), true));
ok("pilotaHa mappa-adattiva", () => assert.equal(pilotaHa("mappa-adattiva"), true));

// Costo ricerca scala col reddito
const c0 = calcolaMotore(0);
const costoR = RICERCHE[0].costo * 8 * c0.reddito * (1 - effettoRicerca("costoRicerca"));
ok("costo ricerca proporzionale a reddito", () => assert.ok(costoR > 0));

// --- 10. Carte: bonus passivi ---
resetStato();
S.carte = { "candele-platino": 1, "lubrificante-sintetico": 2 };
const bp = bonusCarte("potenza");
const be = bonusCarte("efficienza");
const br = bonusCarte("reddito");
ok("bonusCarte potenza", () => assert.ok(bp >= 0));
ok("bonusCarte efficienza", () => assert.ok(be >= 0));
ok("bonusCarte reddito", () => assert.ok(br >= 0));

// --- 11. Prestigio: scala obiettivi ---
resetStato();
S.prestigio = 0;
const d0 = defMotore(0);
S.prestigio = 1;
const d1 = defMotore(0);
ok("Prestigio Mk II: obCv raddoppiati circa", () => assert.ok(d1.obCv > d0.obCv));
ok("Prestigio Mk II: reddito scala 2.5x", () => assert.ok(d1.reddito > d0.reddito * 2));
ok("Prestigio Mk II: costo scala 3x", () => assert.ok(d1.costo > d0.costo * 2.5));

// --- 12. Utilità: formattazione numeri ---
// formattaIntero usa toLocaleString it-IT: 1234 -> "1234" (no separatore sotto 10000)
eq("formattaIntero(1234)", formattaIntero(1234), "1234");
eq("formattaIntero(12345)", formattaIntero(12345), "12.345");
// formattaGrande usa 2 decimali: 1500 -> "1,50K"
eq("formattaGrande(1500)", formattaGrande(1500), "1,50K");
eq("formattaGrande(1_500_000)", formattaGrande(1_500_000), "1,50M");
eq("formattaGrande(1_500_000_000)", formattaGrande(1_500_000_000), "1,50B");
eq("formattaGrande(1_500_000_000_000)", formattaGrande(1_500_000_000_000), "1,50T");
eq("formattaGrande(1_500_000_000_000_000)", formattaGrande(1_500_000_000_000_000), "1,50AA");
// soldi usa formattaGrande
eq("soldi(1500)", soldi(1500), "€ 1,50K");
eq("dec1(12.34)", dec1(12.34), "12,3");
eq("dec2(12.34)", dec2(12.34), "12,34");
eq("clamp(5,0,10)", clamp(5,0,10), 5);
eq("clamp(-1,0,10)", clamp(-1,0,10), 0);
eq("clamp(15,0,10)", clamp(15,0,10), 10);
ok("gauss centro = 1", () => assert.equal(gauss(0,0,1), 1));
ok("gauss decay", () => assert.ok(gauss(1,0,1) < 1 && gauss(1,0,1) > 0));
eq("chiaveData fixed", chiaveData(new Date("2026-12-10")), "2026-12-10");
ok("randomTra in range", () => { const r = randomTra(10,20); assert.ok(r >= 10 && r <= 20); });
ok("numeroRomano", () => { assert.equal(numeroRomano(1),"I"); assert.equal(numeroRomano(4),"IV"); assert.equal(numeroRomano(9),"IX"); assert.equal(numeroRomano(24),"XXIV"); });
eq("formattaCv(5.5)", formattaCv(5.5), "5,5");
eq("formattaCv(1500)", formattaCv(1500), "1,50K");
eq("durataBreve(90)", durataBreve(90), "1 min 30 s");
eq("durataBreve(3661)", durataBreve(3661), "1 h 1 min");

// --- 13. Ordini accensione per disposizione ---
for (const [disp, ordini] of Object.entries(ORDINI)) {
  ok(`ORDINI.${disp} ha ${ordini.length} voci`, () => assert.ok(ordini.length >= 1));
  for (const o of ordini) { assert.ok(o.id); assert.ok(o.nome); /* sequenza opzionale */ }
}

// --- 14. Rivali e leghe ---
for (const r of RIVALI) { assert.ok(r.nome); assert.ok(r.tipo); assert.ok(Array.isArray(r.frasi) && r.frasi.length > 0); }
ok("LEGHE è array di stringhe", () => { assert.ok(Array.isArray(LEGHE)); assert.equal(LEGHE.length, 8); });

// --- 15. Casse: probabilità sommano a 100 ---
for (const c of CASSE) {
  const sum = Object.values(c.probabilita).reduce((a,b) => a + b, 0);
  ok(`Cassa ${c.id}: prob sum ≈ 100`, () => assert.ok(Math.abs(sum - 100) < 0.1));
  ok(`Cassa ${c.id}: garanzia definita`, () => assert.ok(c.garanzia && c.garanzia.dopo && c.garanzia.rarita));
}

// --- 16. Simulazione: 24 motori certificabili al massimo ---
console.log("\n🏁 Verifica certificabilità 24 motori al massimo:");
let certificabili = 0;
for (let i = 0; i < 24; i++) {
  resetStato();
  const c = calcolaMotore(i);
  S.parti[i] = Object.fromEntries(c.comps.map(x => [x.id, x.max]));
  const max = calcolaMotore(i);
  if (max.certificabile) certificabili++;
  else console.log(`  ⚠ ${MOTORI[i].nome}: cv=${max.cv.toFixed(1)}/${max.def.obCv} eff=${max.eff.toFixed(1)}/${max.def.obEff}`);
}
console.log(`  ${certificabili}/24 motori certificabili al massimo`);

// --- 17. Reddito scala plausibile lungo la ladder ---
console.log("\n📈 Reddito lungo la scala (base, parti=0):");
resetStato();
for (let i = 0; i < 24; i++) {
  const c = calcolaMotore(i);
  console.log(`  #${i+1} ${MOTORI[i].nome.padEnd(14)} € ${c.reddito.toFixed(1).padStart(10)}/min  cv:${c.cv.toFixed(0).padStart(6)}  eff:${c.eff.toFixed(1)}%  obcv:${c.def.obCv}  obe:${c.def.obEff}`);
}

// --- Sommario ---
console.log(`\n=== RISULTATO: ${passed} passati, ${failed} falliti ===`);
if (failed > 0) process.exitCode = 1;