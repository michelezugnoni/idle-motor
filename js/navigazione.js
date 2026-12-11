/* ============================================================
   NAVIGAZIONE — Design originale V1
   ============================================================ */
import { AudioMotore } from "./audio.js";
import { renderizzaAssetto } from "./schermo-banco-assetto.js";
import { renderizzaGara } from "./schermo-banco-gara.js";
import { renderizzaRegolazione } from "./schermo-banco-regolazione.js";
import { renderizzaCarte, renderizzaCasse } from "./schermo-casse.js";
import { renderizzaCollezione } from "./schermo-collezione.js";
import { renderizzaComponenti } from "./schermo-motore.js";
import { renderizzaRicerca } from "./schermo-ricerca.js";
import { S, assetto, defMotore } from "./stato.js";
import { $, $$ } from "./util.js";

const SCHERMI = { casse: "schermo-casse", ricerca: "schermo-ricerca", motore: "schermo-motore", collezione: "schermo-collezione", banco: "schermo-banco" };

function vaiSchermo(nome) {
  $$(".voce-nav").forEach(b => b.classList.toggle("attiva", b.dataset.nav === nome));
  for (const k of Object.keys(SCHERMI)) {
    const el = document.getElementById(SCHERMI[k]);
    if (el) el.classList.toggle("attivo", k === nome);
  }
  const main = document.querySelector("main");
  if (main) main.scrollTop = 0;
  if (nome === "casse") { renderizzaCasse(); }
  if (nome === "ricerca") { renderizzaRicerca(); }
  if (nome === "collezione") { renderizzaCollezione(); }
  if (nome === "banco") {
    renderizzaGara(); renderizzaRegolazione(); renderizzaAssetto();
    AudioMotore.aggiorna(0, 0, defMotore(S.motoreCorrente), 0);
  }
  if (nome === "motore") { renderizzaComponenti(); }
}

function collegaNavigazione() {
  $$(".voce-nav").forEach(b => b.addEventListener("click", () => vaiSchermo(b.dataset.nav)));
  $$(".sotto-scheda[data-sottoscheda]").forEach(b => b.addEventListener("click", () => {
    $$(".sotto-scheda[data-sottoscheda]").forEach(x => x.classList.toggle("attiva", x === b));
    const isCasse = b.dataset.sottoscheda === "casse";
    $("#pannelloCasse").classList.toggle("nascosto", !isCasse);
    $("#pannelloCarte").classList.toggle("nascosto", isCasse);
    if (!isCasse) renderizzaCarte(); else renderizzaCasse();
  }));
  $$(".sotto-scheda[data-banco]").forEach(b => b.addEventListener("click", () => {
    $$(".sotto-scheda[data-banco]").forEach(x => x.classList.toggle("attiva", x === b));
    const quale = b.dataset.banco;
    $("#pannelloGara").classList.toggle("nascosto", quale !== "gara");
    $("#pannelloRegolazione").classList.toggle("nascosto", quale !== "regolazione");
    $("#pannelloAssetto").classList.toggle("nascosto", quale !== "assetto");
    if (quale === "gara") renderizzaGara();
    if (quale === "regolazione") renderizzaRegolazione();
    if (quale === "assetto") renderizzaAssetto();
  }));
}

export { vaiSchermo, collegaNavigazione };