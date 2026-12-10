/* Modulo main.js — Motori Idle (replica in italiano) */
import { AudioMotore } from "./audio.js";
import { calcolaMotore } from "./calcolo.js";
import { aggiornaBarraObiettivi, aggiornaIntestazione, apriModale, controllaGiorno, mostraToast } from "./comuni.js";
import { disegnaMotore } from "./disegno.js";
import { collegaNavigazione } from "./navigazione.js";
import { renderizzaAssetto } from "./schermo-banco-assetto.js";
import { aggiornaGaraTick, aggiornaTentativi, garaInCorso, renderizzaGara } from "./schermo-banco-gara.js";
import { renderizzaRegolazione } from "./schermo-banco-regolazione.js";
import { apriNegozio, renderizzaCarte, renderizzaCasse } from "./schermo-casse.js";
import { renderizzaCollezione } from "./schermo-collezione.js";
import { aggiornaSim, angoloAttuale, certificaMotore, collegaPedale, costruisciProssimo, renderizzaComponenti } from "./schermo-motore.js";
import { aggiornaTimerBanchi, controllaRicerche, renderizzaRicerca } from "./schermo-ricerca.js";
import { S, salva, salvaTraUnPo } from "./stato.js";
import { $, clamp, soldi } from "./util.js";

/* ---------- Guadagni offline ---------- */
function guadagniOffline(){
  const ora = Date.now();
  const trascorsiSec = Math.floor((ora - (S.ultimaVolta||ora))/1000);
  S.ultimaVolta = ora;
  if(trascorsiSec < 90) return;
  const minuti = Math.min(180, trascorsiSec/60);
  const calc = calcolaMotore(S.motoreCorrente);
  const guadagno = calc.reddito * minuti * 0.55;
  if(guadagno > 0){
    S.soldi += guadagno;
    const minutiTesto = Math.round(minuti);
    apriModale("<h2>🌙 Mentre eri assente...</h2>" +
      "<div class='testo'>Il motore ha continuato a lavorare in officina per circa <b>" + minutiTesto + " minuti</b> (massimo 3 ore di guadagni offline).</div>" +
      "<div class='riga-obiettivo'><div class='icona-obiettivo'>💰</div><div class='testi'><div class='nome-obiettivo'>Guadagni offline</div><div class='premi'>+ " + soldi(guadagno) + "</div></div></div>" +
      "<div class='testo-debole'>Anche le ricerche in corso sono avanzate durante la tua assenza.</div>" +
      "<button class='btn-verde' id='btnChiudiModale' style='width:100%;'>RITIRA E TORNA IN OFFICINA</button>");
  }
}
/* ---------- Avvio ---------- */
function avvia(){
  controllaGiorno();
  aggiornaTentativi();
  controllaRicerche();
  collegaNavigazione();
  collegaPedale();
  /* pulsante di attivazione/disattivazione suono */
  const widget = $(".widget-giri");
  const btnSuono = document.createElement("button");
  btnSuono.id = "btnSuono";
  btnSuono.title = "Suono del motore";
  btnSuono.style.cssText = "font-size:17px; padding:4px 6px; margin-left:2px;";
  btnSuono.textContent = S.suono ? "🔊" : "🔇";
  btnSuono.addEventListener("click", () => {
    S.suono = !S.suono;
    btnSuono.textContent = S.suono ? "🔊" : "🔇";
    if(S.suono) AudioMotore.assicura(); else AudioMotore.scena();
    salvaTraUnPo();
    mostraToast(S.suono ? "Suono del motore attivato." : "Suono del motore disattivato.");
  });
  if(widget) widget.insertBefore(btnSuono, $(".anello-soldi"));
  const anello = $(".anello-soldi");
  if(anello) anello.addEventListener("click", () => {
    S.autoRev = !S.autoRev;
    salvaTraUnPo();
    mostraToast(S.autoRev ? "Accelerata automatica attivata: il motore sale da solo al limite." : "Accelerata automatica disattivata.");
    if(S.autoRev) AudioMotore.assicura();
  });
  $("#btnCertifica").addEventListener("click", () => {
    if(S.certificati[S.motoreCorrente]) costruisciProssimo();
    else certificaMotore();
  });
  const soldiBtn = $("#uiSoldiBtn");
  if(soldiBtn) soldiBtn.addEventListener("click", apriNegozio);
  guadagniOffline();
  renderizzaComponenti();
  renderizzaCasse();
  renderizzaCarte();
  renderizzaRicerca();
  renderizzaCollezione();
  renderizzaGara();
  renderizzaRegolazione();
  renderizzaAssetto();
  aggiornaIntestazione();
  aggiornaBarraObiettivi();
  /* ciclo principale */
  let ultimo = performance.now();
  function ciclo(ora){
    const dt = clamp((ora - ultimo)/1000, 0, 0.25);
    ultimo = ora;
    const schermoMotoreAttivo = $("#schermo-motore").classList.contains("attivo");
    const schermoBancoAttivo = $("#schermo-banco").classList.contains("attivo");
    if(schermoMotoreAttivo || schermoBancoAttivo || garaInCorso()){
      if(schermoMotoreAttivo) aggiornaSim(dt);
      else { /* al banco: mantieni il disegno fermo ma aggiorna l'audio gara */ }
      aggiornaGaraTick(dt);
      if(schermoBancoAttivo && garaInCorso()){
        disegnaMotore(angoloAttuale(), S.motoreCorrente, {mancate:0, accensione:0.6});
      }
    }
    requestAnimationFrame(ciclo);
  }
  requestAnimationFrame(ciclo);
  /* orologi secondari */
  setInterval(() => {
    aggiornaTentativi();
    aggiornaTimerBanchi();
  }, 1000);
  setInterval(() => { aggiornamentiPeriodici(); }, 4000);
  document.addEventListener("visibilitychange", () => {
    if(document.hidden){ AudioMotore.scena(); salva(); }
    else { S.ultimaVolta = Date.now(); }
  });
  window.addEventListener("beforeunload", salva);
}
function aggiornamentiPeriodici(){
  if($("#schermo-motore").classList.contains("attivo")) renderizzaComponenti();
  if($("#schermo-casse").classList.contains("attivo") && !$("#pannelloCasse").classList.contains("nascosto")) renderizzaCasse();
  aggiornaBarraObiettivi();
  salvaTraUnPo();
}
if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", avvia);
else avvia();