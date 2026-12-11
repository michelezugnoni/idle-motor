/* ============================================================
   BANCO GARA — Race con cambi marcia, rivali, leghe
   ============================================================ */
import { AudioMotore } from "./audio.js";
import { calcolaMotore } from "./calcolo.js";
import { aggiornaIntestazione, aggiungiEsperienzaPass, aggiungiObiettivo, apriModale, mostraToast } from "./comuni.js";
import { DISPOSIZIONI, LEGHE, MOTORI, RIVALI } from "./dati.js";
import { simulaVideo } from "./schermo-casse.js";
import { S, defMotore, salva, salvaTraUnPo } from "./stato.js";
import { $, $$, clamp, dec1, escapeHtml, formattaCv, formattaIntero, randomTra, scegli, soldi } from "./util.js";

let garaRivale = null;
let garaStato = null;

export function aggiornaTentativi() {
  const ora = Date.now();
  const trascorsi = Math.floor((ora - S.tentativi.aggiornato)/1000);
  if (trascorsi >= 120 && S.tentativi.num < 5) {
    S.tentativi.num = Math.min(5, S.tentativi.num + Math.floor(trascorsi/120));
    S.tentativi.aggiornato = ora;
  }
}

function generaRivale() {
  const idx = Math.min(S.motoreCorrente + Math.floor(randomTra(0,3)), 23);
  const base = RIVALI[Math.min(idx, RIVALI.length-1)];
  const def = MOTORI[idx];
  const punteggio = Math.round((def.cv * 0.8 + randomTra(0, def.cv*0.4)) * (1 + S.lega.indice*0.1));
  return {nome:base.nome, tipo:base.tipo, frase:scegli(base.frasi), indice:idx, punteggio};
}

function drawRaceGauge(punteggio, rivaleScore) {
  const cv = document.getElementById("raceGauge");
  if (!cv) return;
  const ctx = cv.getContext("2d");
  const w = cv.width = cv.clientWidth;
  const h = cv.height = cv.clientHeight;
  ctx.clearRect(0,0,w,h);
  /* Track */
  ctx.fillStyle = "#06121d"; ctx.fillRect(0,0,w,h);
  /* Zones */
  const zones = [0, 0.3, 0.55, 0.75, 0.9, 1.0];
  const colors = ["#1a2a3a", "#0d9d63", "#2ee89a", "#ffb84d", "#ff5a5a"];
  for (let i=0;i<zones.length-1;i++) {
    ctx.fillStyle = colors[i];
    ctx.fillRect(w*zones[i], 0, w*(zones[i+1]-zones[i]), h);
  }
  /* Rival marker */
  const rivalX = clamp(rivaleScore / (punteggio + rivaleScore), 0, 1) * w;
  ctx.fillStyle = "#ff5a5a";
  ctx.fillRect(rivalX-2, 0, 4, h);
  /* Player marker (updated via CSS) */
}

/* ---------- Render GARA ---------- */
export function renderizzaGara() {
  if (!garaRivale) garaRivale = generaRivale();
  const calc = calcolaMotore(S.motoreCorrente);
  const prob = clamp(calc.punteggioBanco/(calc.punteggioBanco + garaRivale.punteggio)*100, 2, 98);

  const html = `
    <div class="pannello" style="margin-bottom:10px;">
      <div class="pannello-titolo">AVVERSARIO</div>
      <div style="display:flex;align-items:center;gap:12px;margin-top:8px;">
        <div class="race-avatar" style="width:64px;height:64px;border-radius:12px;background:#081826;border:2px solid var(--cyan);display:grid;place-items:center;font-size:28px;">${MOTORI[garaRivale.indice].disp==="radiale"?"⛲":"⚙"}</div>
        <div>
          <div style="font-weight:900;font-size:14px;">${escapeHtml(garaRivale.nome)}</div>
          <div style="font-size:11px;color:var(--text-dim)">${escapeHtml(garaRivale.tipo)}</div>
          <div style="color:var(--red);font-weight:900;font-family:var(--font-tech);margin-top:2px;">${formattaIntero(garaRivale.punteggio)} pt</div>
        </div>
      </div>
      <div class="fumetto" style="margin-top:10px;">"${escapeHtml(garaRivale.frase)}"</div>
    </div>

    <div class="pannello" style="margin-bottom:10px;">
      <div class="pannello-titolo">IL TUO MOTORE</div>
      <div style="display:flex;align-items:center;gap:12px;margin-top:8px;">
        <div class="race-avatar" style="width:64px;height:64px;border-radius:12px;background:#081826;border:2px solid var(--green);display:grid;place-items:center;font-size:28px;">${MOTORI[S.motoreCorrente].disp==="radiale"?"⛲":"⚙"}</div>
        <div>
          <div style="font-weight:900;font-size:14px;">${escapeHtml(defMotore(S.motoreCorrente).nome)}</div>
          <div style="font-size:11px;color:var(--text-dim)">${escapeHtml(DISPOSIZIONI[defMotore(S.motoreCorrente).disp])}</div>
          <div style="color:var(--green);font-weight:900;font-family:var(--font-tech);margin-top:2px;">${formattaIntero(calc.punteggioBanco)} pt</div>
        </div>
      </div>
      <div style="margin-top:8px;font-size:11px;color:var(--amber);">Probabilità vittoria: <b>${prob}%</b></div>
    </div>

    <div class="pannello">
      <div class="pannello-titolo">GARE DISPONIBILI</div>
      <div style="display:flex;gap:8px;margin-top:8px;">
        <span class="pill-bonus">${S.tentativi.num}/5 tentativi</span>
        <button class="btn-plus" id="btnVideoTentativo" title="Guarda video per +1 tentativo">+</button>
      </div>
      <div style="margin-top:8px;font-size:10px;color:var(--text-dim)">Rigenera 1 ogni 2 min · Max 5</div>
    </div>

    <button class="btn-verde" id="btnAvviaGara" style="width:100%;margin-top:10px;">AVVIA GARA</button>

    <!-- Gara in corso (hidden initially) -->
    <div id="garaInCorso" class="nascosto">
      <div class="pannello" style="margin-top:10px;">
        <div class="pannello-titolo">GARA IN CORSO</div>
        <div class="avviso-cambio" id="avvisoCambio">TIENI PREMUTO IL PEDALE</div>
        <canvas class="race-gauge" id="raceGauge" width="400" height="70"></canvas>
          <div class="race-marker" id="marcatoreCambio"></div>
          <div class="race-gear" id="marcia1">1</div>
          <div class="race-gear" id="marcia2">2</div>
          <div class="race-gear" id="marcia3">3</div>
          <div class="race-gear" id="marcia4">4</div>
        </div>
        <button class="btn-accelera" id="btnPedaleGara" style="margin-top:10px;">
          <span class="titolo-accelera">TIENI PREMUTO PER ACCELERARE</span>
        </button>
        <div style="display:flex;gap:6px;margin-top:8px;justify-content:center;font-size:11px;">
          <span class="tag-livello fatta" id="tagM1">1</span>
          <span class="tag-livello" id="tagM2">2</span>
          <span class="tag-livello" id="tagM3">3</span>
          <span class="tag-livello" id="tagM4">4</span>
        </div>
      </div>
    </div>

    <!-- Esito gara -->
    <div id="esitoGara" class="nascosto"></div>

    <div style="margin-top:10px;display:flex;gap:8px;">
      <button class="btn-scuro" id="btnRivaleNuovo" style="flex:1;">NUOVO RIVALE</button>
      <button class="btn-viola" id="btnVittoriaAuto" style="flex:1;">VITTORIA AUTO ×5</button>
    </div>
  `;

  const def = defMotore(S.motoreCorrente);
  $("#pannelloGara").innerHTML = html;

  /* Event listeners */
  $("#btnAvviaGara")?.addEventListener("click", avviaGara);
  $("#btnPedaleGara")?.addEventListener("pointerdown", e => { e.preventDefault(); if(garaStato) garaStato.premuto=true; AudioMotore.assicura(); });
  $("#btnPedaleGara")?.addEventListener("pointerup", onPedaleUp);
  $("#btnPedaleGara")?.addEventListener("pointerleave", e => { if(garaStato && garaStato.premuto) onPedaleUp(e); });
  window.addEventListener("pointerup", onPedaleUp);
  $("#btnRivaleNuovo")?.addEventListener("click", () => { garaRivale = generaRivale(); renderizzaGara(); });
  $("#btnVittoriaAuto")?.addEventListener("click", vittoriaAutomatica);
  $("#btnVideoTentativo")?.addEventListener("click", () => simulaVideo("tentativo"));

  drawRaceGauge(calc.punteggioBanco, garaRivale.punteggio);
  aggiornaTentativi();
}

function avviaGara() {
  if (garaStato) return;
  if (S.tentativi.num <= 0) { mostraToast("Nessun tentativo! Guarda un video o attendi."); return; }
  S.tentativi.num--; salvaTraUnPo();
  const calc = calcolaMotore(S.motoreCorrente);
  garaStato = {marcia:1, progresso:0, premuto:false, bonusTotale:0, punteggioBase:calc.punteggioBanco, esiti:[]};
  $$("#pannelloGara .pannello").forEach((p,i)=>{ if(i>0) p.classList.add("nascosto"); });
  $("#garaInCorso").classList.remove("nascosto");
  $("#esitoGara").classList.add("nascosto");
  $("#btnAvviaGara").classList.add("nascosto");
  $("#avvisoCambio").textContent = "TIENI PREMUTO IL PEDALE";
  $("#marcatoreCambio").style.left = "0%";
  [1,2,3,4].forEach(m => { const el=$("#marcia"+m); el.className="race-gear "+(m===1?"active":""); });
}

function onPedaleUp(e) {
  if (!garaStato) return;
  const cambio = garaStato.premuto;
  garaStato.premuto = false;
  const pedale = $("#btnPedaleGara"); if(pedale) pedale.classList.remove("pressed");
  if (!cambio) return;
  const p = garaStato.progresso;
  let bonus = 0, testo = "";
  if (p >= 55 && p <= 75) { bonus = 0.15; testo = "Cambio perfetto! ★"; }
  else if (p >= 40 && p <= 90) { bonus = 0.05; testo = "Cambio buono"; }
  else if (p > 90) { bonus = -0.10; testo = "Cambio tardi!"; }
  else { bonus = -0.15; testo = "Cambio anticipato!"; }
  garaStato.bonusTotale += bonus;
  garaStato.esiti.push(testo);
  mostraToast("Marcia " + garaStato.marcia + ": " + testo);
  if (garaStato.marcia >= 4) { fineGara(); return; }
  garaStato.marcia++;
  garaStato.progresso = 0;
  $("#avvisoCambio").textContent = "TIENI PREMUTO IL PEDALE";
  $("#marcatoreCambio").style.left = "0%";
  [1,2,3,4].forEach(m => { const el=$("#marcia"+m); el.className="race-gear "+(m===garaStato.marcia?"active":m<garaStato.marcia?"fatta":""); });
}

export function aggiornaGaraTick(dt) {
  if (!garaStato || !garaStato.premuto) return;
  garaStato.progresso += dt * 120;
  if (garaStato.progresso >= 103) {
    garaStato.bonusTotale -= 0.10;
    garaStato.esiti.push("Cambio tardi!");
    mostraToast("Marcia " + garaStato.marcia + ": Cambio tardi!");
    if (garaStato.marcia >= 4) { fineGara(); return; }
    garaStato.marcia++;
    garaStato.progresso = 0;
    garaStato.premuto = false;
    const pedale = $("#btnPedaleGara"); if(pedale) pedale.classList.remove("pressed");
    $("#avvisoCambio").textContent = "TIENI PREMUTO IL PEDALE";
    $("#marcatoreCambio").style.left = "0%";
    [1,2,3,4].forEach(m => { const el=$("#marcia"+m); el.className="race-gear "+(m===garaStato.marcia?"active":m<garaStato.marcia?"fatta":""); });
    return;
  }
  $("#marcatoreCambio").style.left = clamp(garaStato.progresso, 0, 100) + "%";
  const p = garaStato.progresso;
  const avv = $("#avvisoCambio");
  if (!garaStato.premuto && p > 0) { avv.textContent = "TIENI PREMUTO PER RIPARTIRE"; avv.className = "avviso-cambio tardi"; }
  else { avv.textContent = "MARCIA " + garaStato.marcia + " - TIENI PREMUTO"; avv.className = "avviso-cambio"; }
}

function fineGara() {
  const stato = garaStato;
  garaStato = null;
  const punteggioFinale = Math.max(1, Math.round(stato.punteggioBase * (1 + stato.bonusTotale) * randomTra(0.97, 1.03)));
  const vittoria = punteggioFinale > garaRivale.punteggio;
  S.statistiche.gareGiocate++;
  const premio = assegnaPremioGara(vittoria, punteggioFinale);
  salva();
  const frase = vittoria ? "Vittoria! La frase del rivale: \"" + scegli(RIVALI[garaRivale.indice].frasi) + "\"" : "Sconfitta: \"Te l'avevo detto io...\"";
  const esito = $("#esitoGara");
  if (esito) {
    esito.innerHTML = "<div class='pannello' style='border-color:"+(vittoria?"#1f7a55":"#a8701f")+"'><div class='pannello-titolo' style='color:"+(vittoria?"var(--green)":"var(--amber)")+"'>" +
      (vittoria ? "✓ VITTORIA" : "✗ SCONFITTA") + "</div>" +
      "<div class='testo'>Punteggio finale <b>" + formattaIntero(punteggioFinale) + "</b> contro " + dec1(garaRivale.punteggio) + " di " + escapeHtml(garaRivale.nome) + ".<br>" +
      "Cambi: " + escapeHtml(stato.esiti.join(" ")) + "<br>" + frase + "<br><b>Premio: " + soldi(premio.soldi) + (premio.trofei ? " · 🏆 +" + premio.trofei : "") + "</b></div>" +
      "<button class='btn-verde' id='btnChiudiEsito' style='width:100%;margin-top:10px;'>CONTINUA</button></div>";
    esito.classList.remove("nascosto");
    $("#btnChiudiEsito")?.addEventListener("click", () => { esito.classList.add("nascosto"); renderizzaGara(); });
  }
}

function assegnaPremioGara(vittoria, punteggio) {
  const base = Math.round(calcolaMotore(S.motoreCorrente).reddito * 8 * (vittoria?1.5:0.6));
  const trofei = vittoria ? Math.max(1, Math.floor(punteggio/500)) : 0;
  if (vittoria) { S.trofei += trofei; S.statistiche.gareVinte++; aggiungiObiettivo("gare", 1); }
  return {soldi:base, trofei};
}

export function vittoriaAutomatica() {
  if (S.tentativi.num < 5) { mostraToast("Servono 5 tentativi per la vittoria automatica"); return; }
  S.tentativi.num -= 5; salvaTraUnPo();
  let totSoldi=0, totTrof=0;
  for(let i=0;i<5;i++){ const p=assegnaPremioGara(true, calcolaMotore(S.motoreCorrente).punteggioBanco); totSoldi+=p.soldi; totTrof+=p.trofei; }
  mostraToast("Vittoria auto ×5: +" + soldi(totSoldi) + (totTrof?" · 🏆 "+totTrof:""));
  renderizzaGara();
}

export function garaInCorso() { return !!garaStato; }