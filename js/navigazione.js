/* ============================================================
   NAVIGAZIONE — 5 tab, centro rialzato, notification dots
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

const SCHERMI = {
  casse:"schermo-casse", ricerca:"schermo-ricerca",
  motore:"schermo-motore", collezione:"schermo-collezione", banco:"schermo-banco"
};

export function vaiSchermo(nome) {
  $$(".schermo").forEach(s => s.classList.toggle("attivo", s.id === SCHERMI[nome]));
  $$(".nav-item").forEach(b => b.classList.toggle("attiva", b.dataset.nav === nome));
  $$(".sub-tab").forEach(b => b.classList.remove("attiva"));

  /* Render on show */
  if (nome === "motore") renderizzaComponenti();
  else if (nome === "casse") renderizzaCasse();
  else if (nome === "carte") renderizzaCarte();
  else if (nome === "ricerca") renderizzaRicerca();
  else if (nome === "collezione") renderizzaCollezione();
  else if (nome === "banco") renderizzaGara();
  else if (nome === "regolazione") renderizzaRegolazione();
  else if (nome === "assetto") renderizzaAssetto();
}

function aggiornaDots() {
  const dotCasse = $("#dotCasse");
  const dotRicerca = $("#dotRicerca");
  const dotBanco = $("#dotBanco");
  if (dotCasse) dotCasse.classList.toggle("show", S.chiavi.grigia > 0 || S.chiavi.viola > 0 || S.chiavi.oro > 0);
  if (dotRicerca) {
    const hasReady = S.banchi.some(b => b && Date.now() >= b.fine);
    dotRicerca.classList.toggle("show", hasReady);
  }
  if (dotBanco) {
    const tries = S.tentativi.num || 0;
    dotBanco.classList.toggle("show", tries > 0);
  }
}

export function collegaNavigazione() {
  $$(".nav-item").forEach(btn => {
    btn.addEventListener("click", () => {
      AudioMotore.assicura();
      vaiSchermo(btn.dataset.nav);
    });
  });
  /* Sub-tabs */
  $$(".sub-tab").forEach(btn => {
    btn.addEventListener("click", () => {
      $$(".sub-tab").forEach(b => b.classList.remove("attiva"));
      btn.classList.add("attiva");
      const panel = btn.closest("section").querySelectorAll("[id^=pannello]");
      panel.forEach(p => p.classList.add("nascosto"));
      const target = btn.dataset.sottoscheda || btn.dataset.banco;
      const el = $("#pannello" + (target==="casse"?"Casse":target==="carte"?"Carte":target==="gara"?"Gara":target==="regolazione"?"Regolazione":target==="assetto"?"Assetto":""));
      if (el) el.classList.remove("nascosto");
      if (target==="regolazione") renderizzaRegolazione();
      if (target==="assetto") renderizzaAssetto();
      if (target==="gara") renderizzaGara();
    });
  });
  /* Periodic dot updates */
  setInterval(aggiornaDots, 2000);
  aggiornaDots();
}