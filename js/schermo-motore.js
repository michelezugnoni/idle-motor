/* Modulo schermo-motore.js — Motori Idle (replica in italiano) */
import { AudioMotore } from "./audio.js";
import { calcolaMotore, componenteBloccato, costoComponente } from "./calcolo.js";
import { aggiornaBarraObiettivi, aggiornaIntestazione, aggiungiEsperienzaPass, aggiungiObiettivo, apriModale, chiudiModale, mostraToast } from "./comuni.js";
import { DISPOSIZIONI, ETICHETTE_COLLO, GRUPPI, MOTORI, componentiPerMotore } from "./dati.js";
import { disegnaMotore } from "./disegno.js";
import { renderizzaCollezione } from "./schermo-collezione.js";
import { S, defMotore, livelliDi, regolazioneDi, salva, salvaTraUnPo, testoCilindri } from "./stato.js";
import { $, $$, clamp, dec1, escapeHtml, formattaCv, formattaIntero, numeroRomano, soldi } from "./util.js";

/* ---------- Simulazione in tempo reale ---------- */
let giriAttuali = 0;
let angoloAlbero = 0;
let premuto = false;
let temperaturaAttuale = 22;
let accumuloPopup = 0, timerPopup = 0;
let calcCorrente = null;
let gruppoSelezionato = 0;
let quantitaAcquisto = 1;
let ultimoAggiornamentoUI = 0;

function aggiornaSim(dt){
  const i = S.motoreCorrente;
  const def = defMotore(i);
  calcCorrente = calcolaMotore(i);
  const inAccelerazione = premuto || S.autoRev;
  const giriIdle = Math.max(550, def.giriMax*0.06);
  const target = inAccelerazione ? def.giriMax*0.985 : giriIdle;
  const velocita = inAccelerazione ? 2.0 : 0.9;
  giriAttuali += (target - giriAttuali) * (1 - Math.exp(-dt*velocita));
  if(giriAttuali < 0) giriAttuali = 0;
  angoloAlbero += (giriAttuali/60) * Math.PI*2 * dt;
  const norm = clamp(giriAttuali/def.giriMax, 0, 1);
  /* guadagno */
  const guadagno = calcCorrente.reddito/60 * dt * (0.30 + 1.95*norm*norm);
  S.soldi += guadagno;
  accumuloPopup += guadagno;
  timerPopup += dt;
  if(timerPopup >= 1){
    timerPopup = 0;
    if(accumuloPopup >= 1){
      if(norm > 0.2){
        const el = $("#popupGuadagno");
        el.textContent = "+" + soldi(accumuloPopup);
        el.classList.remove("vola"); void el.offsetWidth; el.classList.add("vola");
      }
      accumuloPopup = 0;
    }
  }
  /* temperatura */
  const tempTarget = clamp(52 + 62*norm*norm*(1.28 - calcCorrente.sottosistemi.surriscaldamento*0.55) + (calcCorrente.battito ? 13 : 0), 20, 128);
  temperaturaAttuale += (tempTarget - temperaturaAttuale) * Math.min(1, dt*0.5);
  /* statistiche obiettivi */
  if(norm > 0.55){
    S.statistiche.secondiAccelerata += dt;
    aggiungiObiettivo("giri", dt);
  }
  AudioMotore.aggiorna(norm, giriAttuali, def, inAccelerazione ? 1 : 0.2);
  /* aghi */
  $("#agoContagiri").style.transform = "rotate(" + (-75 + 150*norm) + "deg)";
  const cvOra = calcCorrente.cv * (0.10 + 0.90*Math.pow(norm, 1.35));
  const normPot = clamp(cvOra/Math.max(1, def.obCv), 0, 1);
  $("#agoPotenza").style.transform = "rotate(" + (-75 + 150*normPot) + "deg)";
  disegnaMotore(angoloAlbero, i, {mancate: calcCorrente.mancatePct, accensione: 0.25 + norm});
  /* testi a frequenza ridotta */
  ultimoAggiornamentoUI += dt;
  if(ultimoAggiornamentoUI > 0.12){
    ultimoAggiornamentoUI = 0;
    aggiornaTestiMotore(def, calcCorrente, norm, cvOra);
    aggiornaBarraObiettivi();
  }
}
function aggiornaTestiMotore(def, calc, norm, cvOra){
  $("#uiGiri").textContent = formattaIntero(giriAttuali);
  $("#uiCoppia").innerHTML = formattaCv(Math.max(0, cvOra*7120/Math.max(300,giriAttuali))) + " <span class='unita'>Nm</span>";
  $("#uiTemperatura").innerHTML = Math.round(temperaturaAttuale) + " <span class='unita'>°C</span>";
  $("#marcatoreTemperatura").style.left = clamp((temperaturaAttuale-40)/90*100, 0, 100) + "%";
  $("#uiPotenza").textContent = formattaCv(cvOra);
  $("#uiEfficienza").textContent = dec1(calc.eff) + "%";
  $("#uiObiettivoEff").textContent = "≥ " + dec1(def.obEff);
  $("#barraEfficienzaMini").style.width = clamp(calc.eff/45*100,0,100) + "%";
  const reg = regolazioneDi(S.motoreCorrente);
  $("#uiMiscela").textContent = dec1(reg.miscela);
  const stato = reg.miscela < 13 ? "RICCA" : reg.miscela > 16.5 ? "MAGRA" : "BUONA";
  const elStato = $("#uiStatoMiscela");
  elStato.textContent = stato;
  elStato.style.color = stato === "BUONA" ? "var(--verde)" : "var(--ambra)";
  $("#marcatoreMiscela").style.left = clamp((reg.miscela-9)/11*100,0,100) + "%";
  $("#uiMancate").textContent = Math.round(calc.mancatePct) + "%";
  $("#uiMancate").style.opacity = calc.mancatePct > 8 ? 1 : 0.65;
  const anello = $("#anelloAuto");
  const riemp = S.autoRev ? 0 : norm;
  anello.style.strokeDashoffset = (94.2*(1-riemp)).toFixed(1);
  anello.style.stroke = S.autoRev ? "#ffb84d" : "";
  aggiornaIntestazione(calc);
  aggiornaBarreCertificazione(def, calc);
}
function aggiornaBarreCertificazione(def, calc){
  $("#uiPosizione").textContent = (S.motoreCorrente+1) + "/24";
  const st = S.stelle[S.motoreCorrente] || 0;
  $("#uiStelle").innerHTML = [1,2,3].map(k => "<span class='"+(k<=st?"piena":"")+"'>★</span>").join("");
  $("#barraPotenza").style.width = clamp(calc.rapportoCv*100,0,100) + "%";
  $("#uiBarraPotenzaTesto").textContent = formattaCv(calc.cv) + " / " + formattaCv(def.obCv) + " CV";
  $("#barraEfficienza").style.width = clamp(calc.rapportoEff*100,0,100) + "%";
  $("#uiBarraEfficienzaTesto").textContent = dec1(calc.eff) + " / " + dec1(def.obEff) + "%";
  const btn = $("#btnCertifica");
  if(S.certificati[S.motoreCorrente]){
    btn.disabled = false; btn.classList.add("pronta");
    btn.textContent = S.motoreCorrente >= 23 ? "RICOSTRUISCI LA SCALA (Mk " + numeroRomano(S.prestigio+2) + ")" : "COSTRUISCI IL PROSSIMO MOTORE ▶";
  } else if(calc.certificabile){
    btn.disabled = false; btn.classList.add("pronta");
    btn.textContent = "CERTIFICA IL MOTORE ✓";
  } else {
    btn.disabled = true; btn.classList.remove("pronta");
    btn.textContent = calc.rapportoCv < 1 ? "CERTIFICAZIONE NON PRONTA — MANCA POTENZA" : "CERTIFICAZIONE NON PRONTA — MANCA EFFICIENZA";
  }
}
/* ---------- Schermata MOTORE: componenti ---------- */
function renderizzaGruppi(calc){
  const migliore = calc.comps.find(c => c.id === calc.colloCompId);
  $("#uiGruppiComponenti").innerHTML = GRUPPI.map((g, gi) => {
    const comps = calc.comps.filter(c => c.gruppo === gi);
    const disponibili = comps.filter(c => livelliDi(S.motoreCorrente, c.id) < c.max && !componenteBloccato(S.motoreCorrente, c)).length;
    const haStella = migliore && migliore.gruppo === gi;
    return "<button class='scheda-gruppo "+(gi===gruppoSelezionato?"attiva":"")+"' data-gruppo='"+gi+"'>" +
      (haStella ? "<span class='stelletta'>★</span> " : "") + escapeHtml(g.nome) +
      (disponibili ? "<span class='contatore'>" + disponibili + "</span>" : "") +
      "</button>";
  }).join("");
  $$("#uiGruppiComponenti .scheda-gruppo").forEach(b => b.addEventListener("click", () => {
    gruppoSelezionato = parseInt(b.dataset.gruppo, 10);
    renderizzaComponenti();
  }));
}
function renderizzaComponenti(){
  const i = S.motoreCorrente;
  const calc = calcolaMotore(i);
  renderizzaGruppi(calc);
  /* suggerimento dinamico */
  const compCollo = calc.comps.find(c => c.id === calc.colloCompId);
  let testoSuggerimento;
  if(calc.battito) testoSuggerimento = "Battito in testa: riduci l'anticipo al banco oppure migliora il raffreddamento.";
  else if(calc.mancatePct > 8) testoSuggerimento = "Mancate accensioni (" + Math.round(calc.mancatePct) + "%): migliora " + (compCollo ? compCollo.nome.toLowerCase() : "le candele") + " per una scintilla più pulita.";
  else testoSuggerimento = (ETICHETTE_COLLO[calc.colloTipo] || "") + " Consigliato: " + (compCollo ? compCollo.nome.toLowerCase() : "");
  $("#uiSuggerimento").textContent = testoSuggerimento;
  const lista = calc.comps.filter(c => c.gruppo === gruppoSelezionato);
  $("#uiComponenti").innerHTML =
    "<div class='riga-bottoni' style='grid-column:1/-1; margin-bottom:2px;'>" +
      "<button class='btn-scuro' id='btnQuantita1' style='padding:7px; font-size:12px;'>Acquisto singolo</button>" +
      "<button class='btn-scuro' id='btnQuantita10' style='padding:7px; font-size:12px;'>Acquisto ×10</button>" +
    "</div>" +
    lista.map(c => {
      const lv = livelliDi(i, c.id);
      const bloccato = componenteBloccato(i, c);
      const maxed = lv >= c.max;
      const costo = costoComponente(i, c, lv);
      const puoComprare = !bloccato && !maxed && S.soldi >= costo;
      const tag = lv === 0 ? "DI SERIE" : (maxed ? "AL MASSIMO" : "POTENZIATO");
      let delta = "";
      if(c.cv > 0.001) delta += "+" + dec1(c.cv*100) + "% potenza";
      if(c.eff > 0.02) delta += (delta ? " · " : "") + "+" + dec1(c.eff*1.5) + " punti efficienza";
      let corpo;
      if(bloccato){
        corpo = "<div class='blocco-testo'>🔒 Richiede<br><b>" + escapeHtml(bloccato.reqNome) + " livello " + bloccato.lvRichiesto + "</b></div>";
      } else if(maxed){
        corpo = "<button class='btn-compra' disabled>AL MASSIMO ✓</button>";
      } else {
        corpo = "<button class='btn-compra' data-compra='"+c.id+"' "+(puoComprare?"":"disabled")+">" +
          (delta ? "<span class='delta'>" + delta + "</span>" : "") + soldi(costo) + "</button>";
      }
      return "<div class='carta-componente "+(c.id===calc.colloCompId && !bloccato ? "migliore":"")+(bloccato?" bloccato":"")+"'>" +
        (c.id===calc.colloCompId && !bloccato ? "<div class='etichetta-migliore'>★ MIGLIORE</div>" : "") +
        "<div class='nome-componente'>" + escapeHtml(c.nome) + "</div>" +
        "<div class='riga-livello'><span class='tag-livello "+(lv>0?"toccato":"")+"'>" + tag + "</span><span class='pipette'>" + lv + "/" + c.max + "</span></div>" +
        "<div class='desc-componente'>" + escapeHtml(c.desc) + "</div>" +
        corpo + "</div>";
    }).join("");
  const b1 = $("#btnQuantita1"), b10 = $("#btnQuantita10");
  if(b1 && b10){
    const stile = (btn, attivo) => { btn.style.borderColor = attivo ? "var(--azzurro)" : ""; btn.style.color = attivo ? "var(--azzurro)" : ""; };
    stile(b1, quantitaAcquisto===1); stile(b10, quantitaAcquisto===10);
    b1.addEventListener("click", () => { quantitaAcquisto = 1; renderizzaComponenti(); });
    b10.addEventListener("click", () => { quantitaAcquisto = 10; renderizzaComponenti(); });
  }
  $$("#uiComponenti [data-compra]").forEach(b => b.addEventListener("click", () => compraComponente(b.dataset.compra)));
  aggiornaBarreCertificazione(defMotore(i), calc);
}
function compraComponente(id){
  const i = S.motoreCorrente;
  const comp = componentiPerMotore(MOTORI[i]).find(c => c.id === id);
  if(!comp) return;
  if(!S.parti[i]) S.parti[i] = {};
  let comprati = 0;
  for(let k = 0; k < quantitaAcquisto; k++){
    const lv = livelliDi(i, id);
    if(lv >= comp.max || componenteBloccato(i, comp)) break;
    const costo = costoComponente(i, comp, lv);
    if(S.soldi < costo) break;
    S.soldi -= costo;
    S.parti[i][id] = lv + 1;
    comprati++;
  }
  if(comprati > 0){
    S.statistiche.miglioramenti += comprati;
    aggiungiObiettivo("componenti", comprati);
    aggiungiEsperienzaPass(comprati * 2);
    salvaTraUnPo();
    renderizzaComponenti();
    aggiornaIntestazione();
  } else {
    mostraToast("Fondi insufficienti per questo componente.");
  }
}
/* ---------- Certificazione e avanzamento ---------- */
function certificaMotore(){
  const i = S.motoreCorrente;
  const calc = calcolaMotore(i);
  if(S.certificati[i] || !calc.certificabile) return;
  const minRap = Math.min(calc.rapportoCv, calc.rapportoEff);
  const stelle = minRap >= 1.30 ? 3 : minRap >= 1.15 ? 2 : 1;
  S.certificati[i] = true;
  S.stelle[i] = stelle;
  S.trofei += stelle;
  aggiungiEsperienzaPass(25);
  salva();
  if(window.navigator && navigator.vibrate) navigator.vibrate([40,40,80]);
  mostraToast("Motore certificato! ★".repeat(stelle));
  apriModale(
    "<h2>✓ Motore certificato</h2>" +
    "<div class='testo'><b>" + escapeHtml(defMotore(i).nome) + "</b> ha superato entrambi i test al limite di giri.</div>" +
    "<div class='riga-obiettivo'><div class='testi'><div class='nome-obiettivo'>Potenza</div><div class='premi'>"+formattaCv(calc.cv)+" / "+formattaCv(defMotore(i).obCv)+" CV</div></div></div>" +
    "<div class='riga-obiettivo'><div class='testi'><div class='nome-obiettivo'>Efficienza</div><div class='premi'>"+dec1(calc.eff)+" / "+dec1(defMotore(i).obEff)+"%</div></div></div>" +
    "<div class='riga-obiettivo'><div class='testi'><div class='nome-obiettivo'>Stelle guadagnate</div><div class='premi' style='font-size:18px; color:var(--ambra);'>★".repeat(stelle) + "☆".repeat(3-stelle) + "</div></div></div>" +
    "<div class='testo'><i>Sapevi che...?</i> " + escapeHtml(defMotore(i).fatto) + "</div>" +
    "<button class='btn-verde' id='btnChiudiModale' style='width:100%;'>TORNA IN OFFICINA</button>"
  );
  renderizzaComponenti(); aggiornaIntestazione(); renderizzaCollezione();
}
function costruisciProssimo(){
  const i = S.motoreCorrente;
  if(!S.certificati[i]) return;
  if(i >= 23){
    apriModale(
      "<h2>♻ Ricostruzione completa</h2>" +
      "<div class='testo'>Hai certificato tutti e 24 i motori, compreso il Ceppo-28. Puoi <b>ricostruire l'intera scala</b> come <b>Mk " + numeroRomano(S.prestigio+2) + "</b>: obiettivi di potenza più alti, costi e redditi scalati.<br><br>Conserverai: <b>carte, ricerche, lega, gettoni e chiavi</b>. Si azzerano: componenti installati e certificazioni.</div>" +
      "<div class='riga-bottoni'><button class='btn-scuro' id='btnAnnullaRicostruzione'>ANNULLA</button><button class='btn-verde' id='btnConfermaRicostruzione'>RICOSTRUISCI</button></div>"
    );
    $("#btnAnnullaRicostruzione").addEventListener("click", chiudiModale);
    $("#btnConfermaRicostruzione").addEventListener("click", () => {
      S.prestigio++;
      S.certificati = []; S.stelle = []; S.parti = {};
      S.motoreCorrente = 0;
      gruppoSelezionato = 0;
      if(S.banchiSbloccati >= 2 && !S.banchi[1]){ /* il banco 2 resta da acquistare */ }
      salva(); chiudiModale();
      mostraToast("Scala ricostruita come Mk " + numeroRomano(S.prestigio+1) + "! Obiettivi più ambiziosi.");
      renderizzaComponenti(); renderizzaCollezione(); aggiornaIntestazione();
    });
    return;
  }
  S.motoreCorrente = i + 1;
  gruppoSelezionato = 0;
  giriAttuali = 0;
  salva();
  const def = defMotore(S.motoreCorrente);
  apriModale(
    "<h2>🔧 Nuovo motore in officina</h2>" +
    "<div class='testo'><b style='font-size:17px;'>" + escapeHtml(def.nome) + "</b><br>" + def.cc.toLocaleString("it-IT") + " cc · " + " " + testoCilindri(def.cyl) + " · " + escapeHtml(DISPOSIZIONI[def.disp]) + " · " + def.tempi + " tempi</div>" +
    "<div class='testo'><i>" + escapeHtml(def.tratto) + "</i></div>" +
    "<div class='testo'><i>Sapevi che...?</i> " + escapeHtml(def.fatto) + "</div>" +
    "<button class='btn-verde' id='btnChiudiModale' style='width:100%;'>COMINCIAMO A COSTRUIRLO</button>"
  );
  renderizzaComponenti(); aggiornaIntestazione(); renderizzaCollezione();
  if(S.motoreCorrente === 5) setTimeout(() => mostraToast("Dal sesto motore: Coppa Settimanale e eventi giornalieri sbloccati al banco!"), 600);
}
function collegaPedale(){
  const palco = $("#palco");
  const btn = $("#btnAccelerare");
  const premi = (e) => {
    if(e && e.preventDefault) e.preventDefault();
    premuto = true;
    AudioMotore.assicura();
    btn.classList.add("premuto");
  };
  const rilascia = (e) => {
    premuto = false;
    btn.classList.remove("premuto");
  };
  palco.addEventListener("pointerdown", premi);
  btn.addEventListener("pointerdown", premi);
  window.addEventListener("pointerup", rilascia);
  window.addEventListener("pointercancel", rilascia);
  palco.addEventListener("contextmenu", e => e.preventDefault());
  btn.addEventListener("contextmenu", e => e.preventDefault());
  btn.addEventListener("keydown", e => { if(e.code === "Space"){ e.preventDefault(); premi(e); } });
  btn.addEventListener("keyup", e => { if(e.code === "Space"){ e.preventDefault(); rilascia(e); } });
}
export function angoloAttuale(){ return angoloAlbero; }

export { aggiornaSim, renderizzaComponenti, certificaMotore, costruisciProssimo, collegaPedale };
