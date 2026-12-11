/* ============================================================
   MAIN — Avvio, loop rAF, guadagni offline, init moduli
   ============================================================ */
import { AudioMotore } from "./audio.js";
import { calcolaMotore } from "./calcolo.js";
import { aggiornaBarraObiettivi, aggiornaIntestazione, apriModale, controllaGiorno, mostraToast } from "./comuni.js";
import { disegnaMotore } from "./disegno.js";
import { collegaNavigazione } from "./navigazione.js";
import { renderizzaAssetto } from "./schermo-banco-assetto.js";
import { aggiornaGaraTick, aggiornaTentativi, garaInCorso, renderizzaGara } from "./schermo-banco-gara.js";
import { renderizzaRegolazione } from "./schermo-banco-regolazione.js";
import { aggiornaTimerBanchi, controllaRicerche, renderizzaRicerca } from "./schermo-ricerca.js";
import { renderizzaCollezione } from "./schermo-collezione.js";
import { renderizzaCasse, renderizzaCarte } from "./schermo-casse.js";
import { aggiornaSim, initMotore } from "./schermo-motore.js";
import { S, salva, salvaTraUnPo } from "./stato.js";
import { $, clamp, soldi } from "./util.js";

/* ------- Guadagni offline ------- */
function guadagniOffline() {
  const ora = Date.now();
  const ore = (ora - (S.ultimaVolta||ora)) / 3.6e6;
  if (ore < 0.05) return;
  const oreEff = Math.min(ore, 3); // cap 3 ore
  const calc = calcolaMotore(S.motoreCorrente);
  const guadagno = Math.round(calc.reddito * oreEff);
  if (guadagno > 0) {
    S.soldi += guadagno;
    S.ultimaVolta = ora;
    /* Advance research benches */
    S.banchi.forEach(b => { if (b) b.fine = Math.max(0, b.fine - oreEff*3.6e6); });
    /* Show modal */
    let html = `<div class='modal-header'><div class='modal-title'>BENTORNATO IN OFFICINA</div></div><div class='modal-body'>
      <div class='pannello'><div class='testo'>Il motore ha lavorato per <b>${Math.round(oreEff*60)} minuti</b> (max 3 ore).</div>
      <div class='riga-obiettivo'><div class='icona-obiettivo'>💰</div><div class='testi'><div class='nome-obiettivo'>Guadagni offline</div><div class='premi'>+ ${soldi(guadagno)}</div></div></div>
      <div class='testo-debole'>Le ricerche in corso sono avanzate durante la tua assenza.</div>
      <button class='btn-verde' id='btnChiudiModale' style='width:100%;'>RITIRA E TORNA IN OFFICINA</button></div>`;
    apriModale(html);
    $("#btnChiudiModale")?.addEventListener("click", chiudiModale);
  }
}

/* ------- Avvio pedale ------- */
function collegaPedale() {
  const stage = $("#palco");
  const btn = $("#btnAccelerare");
  const press = (e) => { if(e&&e.preventDefault) e.preventDefault(); window.premutoMotore = true; AudioMotore.assicura(); btn.classList.add("pressed"); };
  const release = (e) => { window.premutoMotore = false; btn.classList.remove("pressed"); };
  stage.addEventListener("pointerdown", press);
  btn.addEventListener("pointerdown", press);
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);
  stage.addEventListener("contextmenu", e => e.preventDefault());
  btn.addEventListener("contextmenu", e => e.preventDefault());
  btn.addEventListener("keydown", e => { if(e.code==="Space"){ e.preventDefault(); press(e); } });
  btn.addEventListener("keyup", e => { if(e.code==="Space"){ e.preventDefault(); release(e); } });
}

/* ------- Avvio principale ------- */
let lastTs = 0;
function loop(ts) {
  if (!lastTs) lastTs = ts;
  const dt = clamp((ts - lastTs)/1000, 0, 0.25);
  lastTs = ts;

  if (!document.hidden) {
    aggiornaSim(dt);
    if (garaInCorso()) aggiornaGaraTick(dt);
  }
  requestAnimationFrame(loop);
}

function avvia() {
  controllaGiorno();
  aggiornaTentativi();
  controllaRicerche();
  collegaNavigazione();
  collegaPedale();
  initMotore();
  aggiornaTimerBanchi();
  aggiornaBarraObiettivi();
  aggiornaIntestazione();
  renderizzaCollezione();
  renderizzaCasse();
  renderizzaRicerca();
  renderizzaGara();
  renderizzaRegolazione();
  renderizzaAssetto();

  /* Sound toggle */
  const widget = $(".widget-giri") || $("#palco");
  const btnSuono = document.createElement("button");
  btnSuono.id = "btnSuono";
  btnSuono.title = "Suono motore";
  btnSuono.style.cssText = "position:fixed;bottom:90px;right:12px;z-index:30;width:40px;height:40px;border-radius:50%;background:var(--bg-panel);border:1px solid var(--border);display:grid;place-items:center;font-size:16px;box-shadow:0 2px 10px rgba(0,0,0,.3);";
  btnSuono.textContent = S.suono ? "🔊" : "🔇";
  btnSuono.addEventListener("click", () => { S.suono = !S.suono; btnSuono.textContent = S.suono ? "🔊" : "🔇"; });
  document.body.appendChild(btnSuono);

  /* Reset save (dev) */
  if (location.hash === "#reset") {
    if (confirm("Reset completo salvataggio?")) { localStorage.removeItem("motori-idle-it-v1"); location.reload(); }
  }

  guadagniOffline();
  requestAnimationFrame(loop);

  /* Periodic saves */
  setInterval(() => { salvaTraUnPo(); aggiornaTimerBanchi(); aggiornaBarraObiettivi(); }, 30000);
  window.addEventListener("beforeunload", salva);
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", avvia);
else avvia();