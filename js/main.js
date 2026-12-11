/* ============================================================
   MAIN — Avvio, loop rAF, guadagni offline, init moduli (V1)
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
import { aggiornaSim, initMotore, setPremuto, getPremuto } from "./schermo-motore.js";
import { renderizzaCasse } from "./schermo-casse.js";
import { S, salva, salvaTraUnPo } from "./stato.js";
import { $, clamp, soldi } from "./util.js";

/* ------- Guadagni offline ------- */
function guadagniOffline() {
  const ora = Date.now();
  const trascorsiSec = Math.floor((ora - (S.ultimaVolta || ora)) / 1000);
  S.ultimaVolta = ora;
  if (trascorsiSec < 90) return;
  const minuti = Math.min(180, trascorsiSec / 60);
  const calc = calcolaMotore(S.motoreCorrente);
  const guadagno = calc.reddito * minuti * 0.55;
  if (guadagno > 0) {
    S.soldi += guadagno;
    const minutiTesto = Math.round(minuti);
    apriModale("<h2>🌙 Mentre eri assente...</h2>" +
      "<div class='testo'>Il motore ha continuato a lavorare in officina per circa <b>" + minutiTesto + " minuti</b> (massimo 3 ore di guadagni offline).</div>" +
      "<div class='riga-obiettivo'><div class='icona-obiettivo'>💰</div><div class='testi'><div class='nome-obiettivo'>Guadagni offline</div><div class='premi'>+ " + soldi(guadagno) + "</div></div></div>" +
      "<div class='testo-debole'>Anche le ricerche in corso sono avanzate durante la tua assenza.</div>" +
      "<button class='btn-verde' id='btnChiudiModale' style='width:100%;'>RITIRA E TORNA IN OFFICINA</button>");
  }
}

/* ------- Avvio pedale ------- */
function collegaPedale() {
  const stage = $("#palco");
  const btn = $("#btnAccelerare");
  const premi = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setPremuto(true);
    AudioMotore.assicura();
    btn.classList.add("pressed");
  };
  const rilascia = (e) => {
    setPremuto(false);
    btn.classList.remove("pressed");
  };
  stage.addEventListener("pointerdown", premi);
  btn.addEventListener("pointerdown", premi);
  window.addEventListener("pointerup", rilascia);
  window.addEventListener("pointercancel", rilascia);
  stage.addEventListener("contextmenu", e => e.preventDefault());
  btn.addEventListener("contextmenu", e => e.preventDefault());
  btn.addEventListener("keydown", e => { if (e.code === "Space") { e.preventDefault(); premi(e); } });
  btn.addEventListener("keyup", e => { if (e.code === "Space") { e.preventDefault(); rilascia(e); } });
}

/* ------- Avvio principale ------- */
let lastTs = 0;
function loop(ts) {
  if (!lastTs) lastTs = ts;
  const dt = clamp((ts - lastTs) / 1000, 0, 0.25);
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

  /* Sound toggle - nascosto in basso a destra */
  const btnSuono = document.createElement("button");
  btnSuono.id = "btnSuono";
  btnSuono.title = "Suono motore";
  btnSuono.style.cssText = "position:fixed;bottom:90px;right:12px;z-index:30;width:40px;height:40px;border-radius:50%;background:var(--bg-panel);border:1px solid var(--border);display:grid;place-items:center;font-size:16px;box-shadow:0 2px 10px rgba(0,0,0,.3);opacity:0.8;transition:opacity .2s;";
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