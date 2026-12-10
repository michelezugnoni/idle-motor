/* Test headless del core di simulazione (nessun browser richiesto). */
import assert from "node:assert/strict";
import { MOTORI } from "../js/dati.js";
import { calcolaMotore, costoComponente } from "../js/calcolo.js";
import { S, defMotore } from "../js/stato.js";

assert.equal(MOTORI.length, 24, "la scala deve avere 24 motori");

// Stato pulito: nessun componente potenziato.
S.parti = {};
S.regolazioni = {};
S.assetti = {};
S.carte = {};
S.ricercaCompletata = [];

for (let i = 0; i < 24; i++) {
  const def = defMotore(i);
  const calc = calcolaMotore(i);
  assert.equal(calc.comps.length, 12, `motore ${i}: attesi 12 componenti`);
  for (const v of [calc.cv, calc.eff, calc.reddito, calc.punteggioBanco]) {
    assert.ok(Number.isFinite(v), `motore ${i}: valore non finito (${v})`);
  }
  assert.ok(calc.cv > 0, `motore ${i}: CV deve essere positiva`);
  assert.ok(calc.reddito > 0, `motore ${i}: reddito deve essere positivo`);
  assert.ok(calc.eff >= 5 && calc.eff <= 45, `motore ${i}: efficienza fuori intervallo`);
  assert.ok(calc.punteggioBanco >= 1, `motore ${i}: punteggio banco non valido`);
  assert.ok(def.obCv > 0, `motore ${i}: obiettivo CV non valido`);
}

// Potenziare un componente aumenta la potenza del primo motore.
const base = calcolaMotore(0);
const compCv = base.comps.find((c) => c.cv > 0);
assert.ok(compCv, "deve esistere un componente che aumenta i CV");
S.parti[0] = { [compCv.id]: 5 };
const potenziato = calcolaMotore(0);
assert.ok(potenziato.cv > base.cv, "potenza deve crescere con il potenziamento");

// Il costo cresce con il livello.
const costo1 = costoComponente(0, compCv, 1);
const costo5 = costoComponente(0, compCv, 5);
assert.ok(costo5 > costo1, "il costo del componente deve crescere col livello");

// Con tutti i componenti al massimo il primo motore è certificabile.
S.parti = {};
const calcMax = calcolaMotore(0);
S.parti[0] = Object.fromEntries(calcMax.comps.map((c) => [c.id, c.max]));
const alMassimo = calcolaMotore(0);
assert.ok(alMassimo.cv > base.cv * 2, "motore potenziato: CV attesa molto superiore alla base");
assert.equal(alMassimo.certificabile, true, "il primo motore al massimo deve essere certificabile");

console.log("OK — tutti i test del core di calcolo sono passati.");
