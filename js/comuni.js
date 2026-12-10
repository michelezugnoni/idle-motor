/* Modulo comuni.js — Motori Idle (replica in italiano) */
import { calcolaMotore } from "./calcolo.js";
import { OBIETTIVI, PASS_LIVELLI, PREMI_CALENDARIO } from "./dati.js";
import { S, defMotore, salva, salvaTraUnPo } from "./stato.js";
import { $, $$, chiaveData, clamp, escapeHtml, formattaIntero, numeroRomano, soldi } from "./util.js";

function aggiornaIntestazione(calc){
  calc = calc || calcolaMotore(S.motoreCorrente);
  const def = defMotore(S.motoreCorrente);
  $("#uiTrofei").textContent = formattaIntero(S.trofei);
  $("#uiGemme").textContent = formattaIntero(S.gemme);
  $("#uiSoldi").textContent = soldi(S.soldi);
  let nome = def.nome;
  if(S.prestigio > 0) nome += " Mk " + numeroRomano(S.prestigio+1);
  $("#uiNomeMotore").textContent = nome;
  $("#uiReddito").innerHTML = soldi(calc.reddito) + " <span>/min</span>";
}
let timerToast = null;
function mostraToast(testo){
  const t = $("#toast");
  t.textContent = testo;
  t.classList.add("visibile");
  if(timerToast) clearTimeout(timerToast);
  timerToast = setTimeout(() => t.classList.remove("visibile"), 2600);
}
function apriModale(html){
  const radice = $("#radiceModale");
  radice.innerHTML = "<div class='sfondo-modale' id='sfondoModale'><div class='finestra-modale'>" + html + "</div></div>";
  $("#sfondoModale").addEventListener("click", (e) => { if(e.target.id === "sfondoModale") chiudiModale(); });
  const chiudi = $("#btnChiudiModale");
  if(chiudi) chiudi.addEventListener("click", chiudiModale);
}
function chiudiModale(){ $("#radiceModale").innerHTML = ""; }
function applicaRicompense(premi){
  if(!premi) return;
  if(premi.gemme) S.gemme += premi.gemme;
  if(premi.soldi) S.soldi += premi.soldi;
  if(premi.chiaveGrigia) S.chiavi.grigia += premi.chiaveGrigia;
  if(premi.chiaveViola) S.chiavi.viola += premi.chiaveViola;
  if(premi.chiaveOro) S.chiavi.oro += premi.chiaveOro;
  if(premi.trofei) S.trofei += premi.trofei;
  salvaTraUnPo();
}
function testoRicompense(premi){
  const parti = [];
  if(premi.gemme) parti.push("◆ " + premi.gemme);
  if(premi.soldi) parti.push(soldi(premi.soldi));
  if(premi.chiaveGrigia) parti.push("🔑 " + premi.chiaveGrigia + " grigia");
  if(premi.chiaveViola) parti.push("🔑 " + premi.chiaveViola + " viola");
  if(premi.chiaveOro) parti.push("🔑 " + premi.chiaveOro + " oro");
  if(premi.trofei) parti.push("🏆 " + premi.trofei);
  return parti.join(" · ");
}

/* ---------- Obiettivi giornalieri, calendario, pass ---------- */
function controllaGiorno(){
  const oggi = chiaveData();
  if(S.obiettivi.data !== oggi){
    S.obiettivi = {data:oggi, valori:{giri:0, componenti:0, gare:0, casse:0}, riscossi:{}};
    S.cassaExtra = {data:oggi, usate:0};
    S.ruotaData = "";
  }
  if(!S.ruotaData) S.ruotaData = "";
}
function aggiungiObiettivo(id, quantita){
  controllaGiorno();
  if(S.obiettivi.valori[id] === undefined) return;
  S.obiettivi.valori[id] += quantita;
  salvaTraUnPo();
}
function livelloPass(){
  return clamp(Math.floor(S.pass.esperienza/100) + 1, 1, 10);
}
function aggiungiEsperienzaPass(punti){
  const prima = livelloPass();
  S.pass.esperienza += punti;
  const dopo = livelloPass();
  if(dopo > prima){
    mostraToast("Pass Stagione: livello " + dopo + " raggiunto! Riscuoti la ricompensa.");
    if(window.navigator && navigator.vibrate) navigator.vibrate(60);
  }
  salvaTraUnPo();
}
function aggiornaBarraObiettivi(){
  controllaGiorno();
  let completati = 0, pronti = 0;
  for(const o of OBIETTIVI){
    const v = S.obiettivi.valori[o.id] || 0;
    if(v >= o.traguardo) completati++;
    if(v >= o.traguardo && !S.obiettivi.riscossi[o.id]) pronti++;
  }
  const bar = $("#barraObiettivi");
  bar.innerHTML = "<button id='btnApriObiettivi'>🎯 Obiettivi giornalieri <b>" + completati + "/4</b>" +
    (pronti ? " · <b style='color:var(--ambra)'>"+pronti+" premi pronti</b>" : "") + "</button>";
  $("#btnApriObiettivi").addEventListener("click", apriModaleAttivita);
  const regaloPronto = (Date.now() - (S.regaloGratuitoTs||0)) > 4*3600*1000 || !S.regaloGratuitoTs;
  const pC = $("#pallinoCasse"); if(pC) pC.classList.toggle("visibile", regaloPronto);
  const pB = $("#pallinoBanco"); if(pB) pB.classList.toggle("visibile", S.tentativi.num >= 5);
}
function apriModaleAttivita(){
  controllaGiorno();
  const obiettiviHtml = OBIETTIVI.map(o => {
    const v = Math.min(o.traguardo, Math.floor(S.obiettivi.valori[o.id] || 0));
    const fatto = (S.obiettivi.valori[o.id] || 0) >= o.traguardo;
    const riscosso = !!S.obiettivi.riscossi[o.id];
    return "<div class='riga-obiettivo'><div class='icona-obiettivo'>" + o.icona + "</div>" +
      "<div class='testi'><div class='nome-obiettivo'>" + escapeHtml(o.nome) + "</div>" +
      "<div class='barra-sottile'><i style='width:"+clamp(v/o.traguardo*100,0,100)+"%'></i></div>" +
      "<div class='premi'>Premio: " + testoRicompense(o.premi) + " · " + v + "/" + o.traguardo + " " + o.unita + "</div></div>" +
      "<button class='btn-riscatta' data-obiettivo='"+o.id+"' " + ((fatto && !riscosso) ? "" : "disabled") + ">" + (riscosso ? "SCOSSO" : "RISCUOTI") + "</button></div>";
  }).join("");
  const liv = livelloPass();
  const progressoLivello = (S.pass.esperienza % 100);
  const passHtml = PASS_LIVELLI.map((p, idx) => {
    const livello = idx + 1;
    const ottenuta = S.pass.riscossi.includes(livello);
    const sbloccata = liv >= livello;
    return "<div class='pass-cella "+(sbloccata?"ottenuta":"")+"'><span class='num'>" + livello + "</span>" + testoRicompense(p) +
      (sbloccata && !ottenuta ? "<br><button class='btn-riscatta' style='margin-top:5px; padding:4px 8px;' data-pass='"+livello+"'>RISCUOTI</button>" : "") +
      (ottenuta ? "<br><span style='color:var(--verde); font-weight:900;'>OK</span>" : "") + "</div>";
  }).join("");
  apriModale(
    "<h2>🎯 Attività giornaliere</h2>" +
    "<div class='testo'>Completa gli obiettivi per guadagnare gettoni e chiavi. Le gare vinte e le casse aperte contano subito.</div>" +
    "<div class='sezione-titolo'>Obiettivi di oggi</div>" + obiettiviHtml +
    "<div class='sezione-titolo'>Ruota della fortuna</div>" +
    "<div id='contenitoreRuota'><div class='ruota' id='ruotaFortuna'><div class='centro'>GIRA</div></div></div>" +
    "<button class='btn-viola' id='btnGiraRuota' style='width:100%;' " + (S.ruotaData === chiaveData() ? "disabled" : "") + ">" + (S.ruotaData === chiaveData() ? "Hai già girato oggi" : "GIRA LA RUOTA (free)") + "</button>" +
    "<div class='sezione-titolo'>Ricompensa giornaliera</div>" +
    "<div class='testo'>Premio del giorno " + ((S.calendario.giorno||0)+1) + ": <b>" + testoRicompense(PREMI_CALENDARIO[S.calendario.giorno||0]) + "</b></div>" +
    "<button class='btn-verde' id='btnRiscuotiCalendario' style='width:100%;' " + (S.calendario.dataUltimoRiscatto === chiaveData() ? "disabled" : "") + ">" + (S.calendario.dataUltimoRiscatto === chiaveData() ? "GIÀ RISCOSSO OGGI" : "RISCUOTI IL PREMIO DI OGGI") + "</button>" +
    "<div class='sezione-titolo'>Pass Stagione — livello " + liv + "</div>" +
    "<div class='barra-sottile verde' style='margin-bottom:9px;'><i style='width:"+progressoLivello+"%'></i></div>" +
    "<div class='pass-livelli'>" + passHtml + "</div>" +
    "<div class='testo'>Guadagni esperienza giocando: accelerando, migliorando componenti, gareggiando e aprendo casse. Il tracciato Elite è una caratteristica a pagamento della versione originale e qui è solo dimostrativo.</div>" +
    "<button class='btn-scuro' id='btnChiudiModale' style='width:100%; margin-top:6px;'>CHIUDI</button>"
  );
  $$("#radiceModale [data-obiettivo]").forEach(b => b.addEventListener("click", () => {
    const o = OBIETTIVI.find(x => x.id === b.dataset.obiettivo);
    if(o && !S.obiettivi.riscossi[o.id]){
      S.obiettivi.riscossi[o.id] = true;
      applicaRicompense(o.premi);
      mostraToast("Obiettivo completato: " + testoRicompense(o.premi));
      salva(); apriModaleAttivita(); aggiornaIntestazione();
    }
  }));
  $$("#radiceModale [data-pass]").forEach(b => b.addEventListener("click", () => {
    const liv2 = parseInt(b.dataset.pass, 10);
    if(!S.pass.riscossi.includes(liv2)){
      S.pass.riscossi.push(liv2);
      applicaRicompense(PASS_LIVELLI[liv2-1]);
      mostraToast("Ricompensa Pass riscossa: " + testoRicompense(PASS_LIVELLI[liv2-1]));
      salva(); apriModaleAttivita(); aggiornaIntestazione();
    }
  }));
  const btnRuota = $("#btnGiraRuota");
  if(btnRuota && !btnRuota.disabled) btnRuota.addEventListener("click", giraRuota);
  const btnCal = $("#btnRiscuotiCalendario");
  if(btnCal && !btnCal.disabled) btnCal.addEventListener("click", () => {
    const oggi = chiaveData();
    if(S.calendario.dataUltimoRiscatto === oggi) return;
    const premio = PREMI_CALENDARIO[S.calendario.giorno || 0];
    S.calendario.dataUltimoRiscatto = oggi;
    S.calendario.giorno = ((S.calendario.giorno || 0) + 1) % 7;
    applicaRicompense(premio);
    mostraToast("Premio giornaliero: " + testoRicompense(premio));
    salva(); apriModaleAttivita(); aggiornaIntestazione();
  });
}
function giraRuota(){
  const oggi = chiaveData();
  if(S.ruotaData === oggi) return;
  S.ruotaData = oggi;
  const premi = [
    {gemme:15}, {soldi:0}, {gemme:30}, {chiaveGrigia:1}, {gemme:10}, {chiaveViola:1}, {gemme:75}, {soldi:0}
  ];
  const indice = Math.floor(Math.random()*8);
  const gradiBase = 360*5;
  const gradiSettore = indice*45 + 22;
  const ruota = $("#ruotaFortuna");
  if(ruota) ruota.style.transform = "rotate(" + (gradiBase - gradiSettore) + "deg)";
  const btn = $("#btnGiraRuota");
  if(btn){ btn.disabled = true; btn.textContent = "STA GIRANDO..."; }
  setTimeout(() => {
    const premio = premi[indice];
    if(premio.soldi === 0 && !premio.gemme && !premio.chiaveGrigia && !premio.chiaveViola){
      mostraToast("La ruota si ferma su un settore vuoto. Riprova domani!");
    } else {
      applicaRicompense(premio);
      mostraToast("La ruota premia: " + testoRicompense(premio) + "!");
    }
    salva(); aggiornaIntestazione();
    const b = $("#btnGiraRuota"); if(b) b.textContent = "HAI GIÀ GIRATO OGGI";
  }, 2800);
}

export { aggiornaIntestazione, mostraToast, apriModale, chiudiModale, applicaRicompense, testoRicompense, controllaGiorno, aggiungiObiettivo, aggiungiEsperienzaPass, aggiornaBarraObiettivi, apriModaleAttivita, giraRuota };
