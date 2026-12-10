/* Modulo schermo-banco-gara.js — Motori Idle (replica in italiano) */
import { AudioMotore } from "./audio.js";
import { calcolaMotore } from "./calcolo.js";
import { aggiornaIntestazione, aggiungiEsperienzaPass, aggiungiObiettivo, apriModale, mostraToast } from "./comuni.js";
import { LEGHE, MOTORI, RIVALI } from "./dati.js";
import { simulaVideo } from "./schermo-casse.js";
import { S, defMotore, salva, salvaTraUnPo } from "./stato.js";
import { $, $$, clamp, dec1, escapeHtml, formattaCv, formattaIntero, randomTra, scegli, soldi } from "./util.js";

/* ---------- BANCO: gara ---------- */
let garaRivale = null;
let garaStato = null;
function aggiornaTentativi(){
  const ora = Date.now();
  const trascorsi = Math.floor((ora - S.tentativi.aggiornato)/1000);
  if(trascorsi >= 120 && S.tentativi.num < 5){
    const aggiungi = Math.min(5 - S.tentativi.num, Math.floor(trascorsi/120));
    S.tentativi.num += aggiungi;
    S.tentativi.aggiornato += aggiungi*120*1000;
    if(S.tentativi.num >= 5) S.tentativi.aggiornato = ora;
    salvaTraUnPo();
  }
}
function generaRivale(){
  const idx = clamp(S.lega.indice*3 + (S.lega.stadio-1), 0, 23);
  const r = RIVALI[clamp(Math.floor(idx/2), 0, RIVALI.length-1)];
  const defR = MOTORI[idx];
  const punteggio = Math.max(1.2, defR.obCv * (0.30 + 0.10*S.lega.stadio) * randomTra(0.9, 1.08));
  return {indice:idx, nome:r.nome, tipo:r.tipo, frase:scegli(r.frasi), punteggio};
}
function renderizzaGara(){
  aggiornaTentativi();
  if(!garaRivale) garaRivale = generaRivale();
  const calc = calcolaMotore(S.motoreCorrente);
  const def = defMotore(S.motoreCorrente);
  const punteggio = calc.punteggioBanco;
  const probabilita = clamp(punteggio/(punteggio + garaRivale.punteggio)*100, 2, 98);
  const etichettaEsito = probabilita >= 85 ? "VITTORIA CERTA" : probabilita >= 60 ? "FAVORITO" : probabilita >= 40 ? "EQUILIBRATA" : "SFAVORITO";
  const puntiStadio = Array.from({length:5}, (_,k) => {
    if(k === 4) return "<span class='punto-stadio boss' title='Sfida finale di lega'>◆</span>";
    return "<span class='punto-stadio "+(k < S.lega.stadio-1 ? "fatto":"")+"'></span>";
  }).join("");
  const biglietti = "🎟".repeat(S.tentativi.num) + "🎟".repeat(5-S.tentativi.num).replace(/🎟/g, "·");
  const sicuro = probabilita >= 85;
  $("#pannelloGara").innerHTML =
    "<div class='pannello carta-lega'>" +
      "<div class='scudo-lega'>" + (S.lega.indice+1) + "</div>" +
      "<div class='dettaglio-lega'><div class='nome-lega'>" + escapeHtml(LEGHE[clamp(S.lega.indice,0,LEGHE.length-1)]) + " · Lega</div>" +
      "<div class='riga-stadio'><span class='stadio-label'>STADIO</span><span class='stadio-num'>" + S.lega.stadio + "</span>" +
      "<span class='punti-stadio'>" + puntiStadio + "<span style='margin-left:4px;'>" + (S.lega.stadio >= 5 ? "SFIDA FINALE" : "FINALE tra " + (5-S.lega.stadio)) + "</span></span></div></div>" +
      "<div><div class='casella-reddito'><b>+" + Math.round((S.lega.indice*5 + (S.lega.stadio-1))*100)/100 *100/100 + "%</b><span>REDDITO</span></div>" +
      "<button class='btn-classifiche' id='btnClassifiche'>🏅 CLASSIFICHE</button></div>" +
    "</div>" +
    "<div class='pannello carta-vs'>" +
      "<div class='griglia-vs'>" +
        "<div class='lato-vs'><div class='miniatura-vs'>" + (def.disp==="radiale" ? "✳" : "⚙") + "</div><span class='tag-lato'>TU</span>" +
          "<div class='punteggio-vs' style='color:var(--azzurro);'>⚡" + formattaIntero(punteggio) + "</div><div class='unita-punteggio'>PUNTEGGIO AL BANCO</div>" +
          "<div class='nome-avversario'>" + escapeHtml(def.nome) + "</div><div class='tipo-avversario'>" + formattaCv(calc.cv) + " CV · " + dec1(calc.eff) + "%</div></div>" +
        "<div class='cerchio-vs'>VS</div>" +
        "<div class='lato-vs rivale'><div class='miniatura-vs'>" + (MOTORI[garaRivale.indice].disp==="radiale" ? "✳" : "🔩") + "</div><span class='tag-lato'>RIVALE</span>" +
          "<div class='punteggio-vs' style='color:var(--rosso);'>⚡" + dec1(garaRivale.punteggio) + "</div><div class='unita-punteggio'>PUNTEGGIO AL BANCO</div>" +
          "<div class='nome-avversario'>" + escapeHtml(garaRivale.nome) + "</div><div class='tipo-avversario'>" + escapeHtml(garaRivale.tipo) + "</div></div>" +
      "</div>" +
      "<div class='fumetto'>“" + escapeHtml(garaRivale.frase) + "”</div>" +
      "<canvas class='grafico-gara' id='graficoGara' width='720' height='168'></canvas>" +
      "<div class='riga-probabilita'><span>CHANCE DI VITTORIA</span><div class='barra-probabilita-gara'><i style='width:"+probabilita+"%'></i></div><span class='esito-probabilita'>" + etichettaEsito + "</span></div>" +
      "<div class='testo-debole' style='margin-top:6px;'>Vince il punteggio più alto. Nella gara manuale cambia marcia nel momento giusto per guadagnare punti extra.</div>" +
    "</div>" +
    "<div id='areaInterazioneGara'>" +
      "<div class='riga-tentativi'><span class='tentativi'><span class='biglietti'>" + biglietti + "</span> Tentativi " + S.tentativi.num + "/5</span>" +
      "<button class='btn-scuro' id='btnRaddoppiaPremio' style='padding:8px 11px; font-size:12px;' " + (S.tentativi.num>0?"":"disabled") + ">PREMIO DOPPIO (guarda)</button></div>" +
      "<div class='riga-bottoni'>" +
        "<button class='btn-scuro' id='btnAvviaGara' " + (S.tentativi.num>0?"":"disabled") + ">🏁 SFIDA<span style='display:block; font-size:10.5px; font-weight:700;'>" + etichettaEsito + "</span></button>" +
        "<button class='btn-verde' id='btnAutoVinci' " + (sicuro && S.tentativi.num>0 ? "" : "disabled") + ">VITTORIA AUTOMATICA ×5<span style='display:block; font-size:10.5px;'>vince tutto lei</span></button>" +
      "</div>" +
      "<div id='esitoGara' style='margin-top:10px;'></div>" +
    "</div>";
  disegnaGraficoGara(punteggio, garaRivale.punteggio);
  const btnAvvia = $("#btnAvviaGara");
  if(btnAvvia) btnAvvia.addEventListener("click", avviaGara);
  const btnAuto = $("#btnAutoVinci");
  if(btnAuto) btnAuto.addEventListener("click", vittoriaAutomatica);
  const btnClass = $("#btnClassifiche");
  if(btnClass) btnClass.addEventListener("click", apriClassifiche);
  const btnDoppio = $("#btnRaddoppiaPremio");
  if(btnDoppio) btnDoppio.addEventListener("click", () => {
    simulaVideo(() => {
      const premio = Math.round(calcolaMotore(S.motoreCorrente).reddito * 8);
      S.soldi += premio;
      salva(); mostraToast("Premio raddoppio simulato: +" + soldi(premio));
      aggiornaIntestazione();
    });
  });
}
function disegnaGraficoGara(pTu, pRivale){
  const telaG = $("#graficoGara");
  if(!telaG) return;
  const c = telaG.getContext("2d");
  const W = telaG.width, H = telaG.height;
  c.clearRect(0,0,W,H);
  c.strokeStyle = "rgba(85,199,245,.14)"; c.lineWidth = 1;
  for(let x = 40; x < W-60; x += 54){ c.beginPath(); c.moveTo(x,10); c.lineTo(x,H-24); c.stroke(); }
  for(let y = 16; y < H-14; y += 30){ c.beginPath(); c.moveTo(16,y); c.lineTo(W-60,y); c.stroke(); }
  const maxP = Math.max(pTu, pRivale, 1);
  const yDi = (p) => H - 26 - (p/maxP)*(H-58);
  /* linea rivale */
  c.strokeStyle = "#ff5a5a"; c.lineWidth = 4; c.beginPath();
  c.moveTo(18, yDi(pRivale*0.96));
  c.quadraticCurveTo(W*0.5, yDi(pRivale*0.99), W-96, yDi(pRivale));
  c.stroke();
  /* linea tua */
  c.strokeStyle = "#55c7f5"; c.lineWidth = 4.5; c.beginPath();
  const yStart = Math.min(yDi(pTu*0.25), yDi(pRivale));
  c.moveTo(18, yStart);
  c.quadraticCurveTo(W*0.45, yDi(pTu*0.72), W-96, yDi(pTu));
  c.stroke();
  /* traguardo a scacchi */
  const xF = W-92;
  for(let r = 0; r < 4; r++) for(let col = 0; col < 2; col++){
    c.fillStyle = (r+col)%2 ? "#0b1e2e" : "#cfe5f2";
    c.fillRect(xF + col*11, 18 + r*22, 11, 22);
  }
  c.fillStyle = "#55c7f5"; c.font = "bold 25px Segoe UI"; c.fillText("TU " + formattaIntero(pTu), 18, 30);
  c.fillStyle = "#ff7b7b"; c.fillText("RIVALE " + dec1(pRivale), 170, 30);
}
function apriClassifiche(){
  const voci = [
    {nome:"TU (" + defMotore(S.motoreCorrente).nome + ")", punti: S.trofei, tu:true},
    {nome:"Teo · W16", punti: 42}, {nome:"Ada · Radiale-7", punti: 37},
    {nome:"Marco · V8 5.0", punti: 31}, {nome:"Silvia · Sei in linea", punti: 26},
    {nome:"Renato · Quattro in linea", punti: 19}, {nome:"Fabia · V-Twin", punti: 12}
  ].sort((a,b) => b.punti - a.punti);
  const righe = voci.map((v,idx) =>
    "<div class='riga-classifica' style='"+(v.tu?"color:var(--azzurro); font-weight:900;":"")+"'><span>" + (idx+1) + ". " + escapeHtml(v.nome) + "</span><span>🏆 " + formattaIntero(v.punti) + "</span></div>"
  ).join("");
  apriModale("<h2>🏅 Classifiche di lega</h2><div class='testo'>Scala le leghe vincendo al banco: ogni lega aumenta il reddito dell'officina del 5%. Da Esordienti a Leggenda.</div>" + righe +
    "<button class='btn-verde' id='btnChiudiModale' style='width:100%; margin-top:12px;'>CHIUDI</button>");
}
function consumaTentativo(){
  aggiornaTentativi();
  if(S.tentativi.num <= 0) return false;
  if(S.tentativi.num === 5) S.tentativi.aggiornato = Date.now();
  S.tentativi.num--;
  salvaTraUnPo();
  return true;
}
function avanzaLega(){
  if(S.lega.stadio >= 5){
    S.lega.stadio = 1;
    S.lega.indice = clamp(S.lega.indice + 1, 0, LEGHE.length-1);
    mostraToast("Promosso alla lega " + LEGHE[S.lega.indice] + "! Reddito aumentato.");
  } else {
    S.lega.stadio++;
  }
}
function assegnaPremioGara(vittoria, punteggioFinale){
  const calc = calcolaMotore(S.motoreCorrente);
  if(vittoria){
    const soldiPremio = Math.round(calc.reddito*6 + punteggioFinale*0.4);
    S.soldi += soldiPremio;
    S.trofei += 3;
    S.statistiche.gareVinte++;
    aggiungiObiettivo("gare", 1);
    aggiungiEsperienzaPass(8);
    avanzaLega();
    return {soldi:soldiPremio, trofei:3};
  }
  const soldiPremio = Math.round(calc.reddito*1.5);
  S.soldi += soldiPremio;
  aggiungiEsperienzaPass(3);
  return {soldi:soldiPremio, trofei:0};
}
function avviaGara(){
  if(garaStato) return;
  if(!consumaTentativo()){ mostraToast("Tentativi esauriti: se ne ricarica uno ogni 2 minuti."); return; }
  const calc = calcolaMotore(S.motoreCorrente);
  garaStato = {marcia:1, progresso:0, premuto:false, bonusTotale:0, punteggioBase:calc.punteggioBanco, esiti:[]};
  const area = $("#areaInterazioneGara");
  if(!area){ renderizzaGara(); return; }
  area.innerHTML =
    "<div class='pannello pannello-cambio'>" +
      "<div class='pannello-titolo'>Gara in corso — tieni premuto e molla al momento giusto</div>" +
      "<div class='gear-indicatore' id='gearIndicatore'>" + [1,2,3,4].map(m => "<i data-marcia='"+m+"'>"+m+"</i>").join("") + "</div>" +
      "<div class='barra-cambio'><div class='marcatore-cambio' id='marcatoreCambio'></div></div>" +
      "<div class='avviso-cambio' id='avvisoCambio'>TIENI PREMUTO IL PEDALE</div>" +
      "<div class='testo-debole'>Zona verde = cambio perfetto (+8%). Zona ambra = buono (+3%). Fuori giri = penalità.</div>" +
    "</div>" +
    "<button class='btn-accelera' id='btnPedaleGara'><span class='titolo-accelera'>TIENI PREMUTO PER ACCELERARE</span><span class='sotto-accelera'>rilascia per cambiare marcia</span></button>" +
    "<div id='esitoGara'></div>";
  aggiornaIndicatoreGara();
  const pedale = $("#btnPedaleGara");
  const premi = (e) => { e.preventDefault(); if(garaStato){ garaStato.premuto = true; AudioMotore.assicura(); pedale.classList.add("premuto"); } };
  const rilascia = (e) => {
    if(e) e.preventDefault();
    if(!garaStato) return;
    const cambio = garaStato.premuto;
    garaStato.premuto = false;
    pedale.classList.remove("premuto");
    if(cambio) cambioMarcia(false);
  };
  pedale.addEventListener("pointerdown", premi);
  pedale.addEventListener("pointerup", rilascia);
  pedale.addEventListener("pointercancel", rilascia);
  pedale.addEventListener("pointerleave", (e) => { if(garaStato && garaStato.premuto) rilascia(e); });
}
function aggiornaIndicatoreGara(){
  if(!garaStato) return;
  const marc = $("#marcatoreCambio"), avv = $("#avvisoCambio");
  if(marc) marc.style.left = clamp(garaStato.progresso, 0, 100) + "%";
  $$("#gearIndicatore i").forEach(el => {
    const m = parseInt(el.dataset.marcia, 10);
    el.className = m < garaStato.marcia ? "fatta" : m === garaStato.marcia ? "attiva" : "";
  });
  if(avv){
    const p = garaStato.progresso;
    if(!garaStato.premuto && p > 0){ avv.textContent = "TIENI PREMUTO PER RIPARTIRE"; avv.className = "avviso-cambio"; }
    else if(p >= 80 && p <= 94){ avv.textContent = "MOLLA ORA! ★"; avv.className = "avviso-cambio pronto"; }
    else if(p > 94){ avv.textContent = "TARDI! MOLLA SUBITO"; avv.className = "avviso-cambio tardi"; }
    else if(p >= 68){ avv.textContent = "QUASI... PREPARATI"; avv.className = "avviso-cambio"; }
    else { avv.textContent = "MARCA " + garaStato.marcia + " — TIENI PREMUTO"; avv.className = "avviso-cambio"; }
  }
}
function cambioMarcia(automatico){
  if(!garaStato) return;
  const p = garaStato.progresso;
  let bonus = 0, testo = "";
  if(automatico){ bonus = -0.06; testo = "Fuori giri!"; }
  else if(p >= 80 && p <= 94){ bonus = 0.08; testo = "Cambio perfetto! ★"; }
  else if(p >= 68 && p < 80){ bonus = 0.03; testo = "Buon cambio."; }
  else if(p > 94){ bonus = -0.03; testo = "Troppo tardi."; }
  else { bonus = -0.02; testo = "Cambio anticipato."; }
  garaStato.bonusTotale += bonus;
  garaStato.esiti.push(testo);
  mostraToast("Marcia " + garaStato.marcia + ": " + testo);
  if(garaStato.marcia >= 4){ fineGara(); return; }
  garaStato.marcia++;
  garaStato.progresso = 0;
  aggiornaIndicatoreGara();
}
function fineGara(){
  const stato = garaStato;
  garaStato = null;
  const punteggioFinale = Math.max(1, Math.round(stato.punteggioBase * (1 + stato.bonusTotale) * randomTra(0.97, 1.03)));
  const vittoria = punteggioFinale > garaRivale.punteggio;
  S.statistiche.gareGiocate++;
  const premio = assegnaPremioGara(vittoria, punteggioFinale);
  salva();
  const frase = vittoria ? "Vittoria! La frase del rivale: “Ci risentiamo alla prossima.”" : "Sconfitta: “Te l'avevo detto io...”";
  renderizzaGara();
  const esito = $("#esitoGara");
  if(esito){
    esito.innerHTML = "<div class='pannello' style='border-color:"+(vittoria?"#1f7a55":"#a8701f")+"'><div class='pannello-titolo' style='color:"+(vittoria?"var(--verde)":"var(--ambra)")+"'>" +
      (vittoria ? "✓ VITTORIA" : "✗ SCONFITTA") + "</div>" +
      "<div class='testo'>Punteggio finale <b>" + formattaIntero(punteggioFinale) + "</b> contro " + dec1(garaRivale.punteggio) + " di " + escapeHtml(garaRivale.nome) + ".<br>" +
      "Cambi: " + escapeHtml(stato.esiti.join(" ")) + "<br>" + frase + "<br><b>Premio: " + soldi(premio.soldi) + (premio.trofei ? " · 🏆 +" + premio.trofei : "") + "</b></div>" +
      "<button class='btn-verde' id='btnNuovaGara' style='width:100%; margin-top:8px;'>NUOVA SFIDA</button></div>";
    const bn = $("#btnNuovaGara");
    if(bn) bn.addEventListener("click", () => { garaRivale = generaRivale(); renderizzaGara(); });
  }
  aggiornaIntestazione();
  renderizzaBarraTentativi();
}
function renderizzaBarraTentativi(){ aggiornaTentativi(); }
function vittoriaAutomatica(){
  let vinte = 0, giocate = 0, guadagnoTotale = 0;
  while(giocate < 5 && S.tentativi.num > 0){
    consumaTentativo();
    const calc = calcolaMotore(S.motoreCorrente);
    const riv = generaRivale();
    const punteggio = Math.round(calc.punteggioBanco * randomTra(0.97, 1.03));
    const vittoria = punteggio > riv.punteggio;
    S.statistiche.gareGiocate++;
    const premio = assegnaPremioGara(vittoria, punteggio);
    guadagnoTotale += premio.soldi;
    if(vittoria) vinte++;
    giocate++;
  }
  garaRivale = generaRivale();
  salva();
  apriModale("<h2>🏁 Vittoria automatica ×5</h2>" +
    "<div class='testo'>Simulate " + giocate + " gare: <b>" + vinte + " vittorie</b>.<br>Premio totale: <b>" + soldi(guadagnoTotale) + "</b></div>" +
    "<button class='btn-verde' id='btnChiudiModale' style='width:100%;'>CONTINUA</button>");
  renderizzaGara(); aggiornaIntestazione();
}
function aggiornaGaraTick(dt){
  if(!garaStato || !garaStato.premuto) return;
  garaStato.progresso += dt * 46;
  if(garaStato.progresso >= 103){
    garaStato.premuto = false;
    const pedale = $("#btnPedaleGara"); if(pedale) pedale.classList.remove("premuto");
    cambioMarcia(true);
    aggiornaIndicatoreGara();
    return;
  }
  aggiornaIndicatoreGara();
  const def = defMotore(S.motoreCorrente);
  const norm = clamp(garaStato.progresso/100, 0, 1);
  AudioMotore.aggiorna(norm, def.giriMax*(0.25 + 0.7*norm), def, 1);
}
export function garaInCorso(){ return !!garaStato; }

export { renderizzaGara, aggiornaGaraTick, aggiornaTentativi };
