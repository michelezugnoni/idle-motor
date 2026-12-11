/* ============================================================
   RICERCA (LAB) — Design originale V1
   ============================================================ */
import { calcolaMotore } from "./calcolo.js";
import { aggiornaIntestazione, aggiungiEsperienzaPass, mostraToast } from "./comuni.js";
import { RAMI, RICERCHE } from "./dati.js";
import { S, effettoRicerca, salva } from "./stato.js";
import { $, $$, clamp, durataBreve, escapeHtml, formattaIntero, scegli, soldi } from "./util.js";

let ramoSelezionato = "accensione";

export function selezionaRamo(id) { ramoSelezionato = id; }

function costoRicerca(r) {
  const calc = calcolaMotore(S.motoreCorrente);
  const sconto = effettoRicerca("costoRicerca");
  return Math.max(5, Math.round(calc.reddito * r.costo * 8 * (1 - sconto)));
}

function tempoRicerca(r) {
  const sconto = effettoRicerca("tempoRicerca");
  return Math.max(30, Math.round(r.tempo * (1 - sconto)));
}

function bancoLibero() {
  for (let k = 0; k < S.banchiSbloccati; k++) { if (!S.banchi[k]) return k; }
  return -1;
}

export function controllaRicerche() {
  const ora = Date.now();
  let cambiato = false;
  for (let k = 0; k < 3; k++) {
    const b = S.banchi[k];
    if (b && b.fineTs <= ora) {
      const r = RICERCHE.find(x => x.id === b.progettoId);
      S.banchi[k] = null;
      if (r && !S.ricercaCompletata.includes(r.id)) {
        S.ricercaCompletata.push(r.id);
        mostraToast("Ricerca completata: " + r.nome + " ✓");
        if (r.effetto && r.effetto.sblocca === "anticipo") setTimeout(() => mostraToast("Sbloccata la regolazione dell'anticipo al banco!"), 1200);
        if (r.effetto && r.effetto.sblocca === "fasatura") setTimeout(() => mostraToast("Sbloccata la regolazione della fasatura al banco!"), 1200);
        aggiungiEsperienzaPass(10);
      }
      cambiato = true;
    }
  }
  if (cambiato) {
    salva();
    renderizzaRicerca();
    renderizzaRegolazione();
  }
}

export function renderizzaRicerca() {
  controllaRicerche();
  const scontoTempo = Math.round(effettoRicerca("tempoRicerca") * 100);
  const scontoCosto = Math.round(effettoRicerca("costoRicerca") * 100);

  /* banchi */
  let banchiHtml = "";
  for (let k = 0; k < 3; k++) {
    const sbloccato = k < S.banchiSbloccati;
    const b = S.banchi[k];
    let interno = "";
    if (!sbloccato) {
      if (k === 1) {
        const prezzo = 2500;
        if (S.prestigio < 1) interno = "<div style='font-size:20px;'>🔒</div><div class='sotto-banco'>◆ " + formattaIntero(prezzo) + "<br>Si apre con la ricostruzione Mk II</div>";
        else interno = "<div class='sotto-banco'>◆ " + formattaIntero(prezzo) + "</div><button class='btn-viola' style='padding:7px 11px; font-size:12px;' data-compera-banco='1' " + (S.gemme >= prezzo ? "" : "disabled") + ">SBLOCCA</button>";
      } else {
        interno = "<div style='font-size:20px;'>🔒</div><div class='sotto-banco'>◆ " + formattaIntero(6000) + "<br>dopo il banco 2</div>";
      }
      if (k === 2 && S.banchiSbloccati >= 2) {
        const prezzo = 6000;
        interno = "<div class='sotto-banco'>◆ " + formattaIntero(prezzo) + "</div><button class='btn-viola' style='padding:7px 11px; font-size:12px;' data-compera-banco='2' " + (S.gemme >= prezzo ? "" : "disabled") + ">SBLOCCA</button>";
      }
      banchiHtml += "<div class='banco'><div class='etichetta-banco'>BANCO " + (k + 1) + "</div>" + interno + "</div>";
    } else if (!b) {
      banchiHtml += "<div class='banco'><div class='etichetta-banco'>BANCO " + (k + 1) + "</div><div class='piu-circolo'>+</div><div class='vuoto'>BANCO LIBERO</div><div class='sotto-banco'>scegli un progetto qui sotto</div></div>";
    } else {
      const r = RICERCHE.find(x => x.id === b.progettoId);
      const rimasti = Math.max(0, (b.fineTs - Date.now()) / 1000);
      const progresso = clamp(1 - rimasti / Math.max(1, b.durataSec), 0, 1);
      banchiHtml += "<div class='banco occupato'><div class='etichetta-banco'>BANCO " + (k + 1) + "</div><div class='nome-progetto'>" + escapeHtml(r ? r.nome : "") + "</div>" +
        "<div class='barra-tempo'><i style='width:" + (progresso * 100) + "%' data-barra-banco='" + k + "'></i></div>" +
        "<div class='sotto-banco' data-resta-banco='" + k + "'>⏱ " + durataBreve(rimasti) + "</div></div>";
    }
  }

  const ramiHtml = RAMI.map(r => {
    const progetti = RICERCHE.filter(x => x.ramo === r.id);
    const pronto = progetti.some(x => !S.ricercaCompletata.includes(x.id) && (!x.req || S.ricercaCompletata.includes(x.req)) && !S.banchi.some(b => b && b.progettoId === x.id));
    const attivi = progetti.some(x => S.banchi.some(b => b && b.progettoId === x.id));
    return "<button class='ramo " + (ramoSelezionato === r.id ? "attivo" : "") + (pronto ? " ha-pronto" : "") + "' data-ramo='" + r.id + "'><i class='pallino-ramo'></i>" + r.nome + "</button>";
  }).join("");

  const ramo = RAMI.find(r => r.id === ramoSelezionato);
  const progettiVisibili = RICERCHE.filter(x => x.ramo === ramoSelezionato);
  const libero = bancoLibero();
  let prossimoAssegnato = false;
  const progettiHtml = progettiVisibili.map(r => {
    const completato = S.ricercaCompletata.includes(r.id);
    const inCorso = S.banchi.some(b => b && b.progettoId === r.id);
    const reqFatta = !r.req || S.ricercaCompletata.includes(r.req);
    const reqNome = r.req ? (RICERCHE.find(x => x.id === r.req) || {}).nome : "";
    const costo = costoRicerca(r);
    const puoIniziare = !completato && !inCorso && reqFatta && libero >= 0 && S.soldi >= costo;
    let classe = "", azione = "";
    let tag = "";
    if (completato) { classe = "completato"; tag = "<span class='tag' style='background:#0b3325; color:var(--green); border-color:#1f7a55;'>COMPLETATO ✓</span>"; }
    else if (inCorso) {
      classe = "pronto";
      const b = S.banchi.find(x => x && x.progettoId === r.id);
      azione = "<div class='meta'><div><div class='costo' style='color:var(--azzurro);'>IN CORSO</div><div class='durata'>⏱ " + durataBreve(Math.max(0, (b.fineTs - Date.now()) / 1000)) + " rimasti (anche a gioco chiuso)</div></div></div>";
    } else if (!reqFatta) {
      classe = "bloccato";
      azione = "<div class='requisito'>🔒 Richiede <b style='color:#cfe5f2;'>" + escapeHtml(reqNome) + "</b></div>";
    } else {
      classe = "pronto";
      if (!prossimoAssegnato) { tag = "<span class='tag tag-prossimo'>★ PROSSIMO</span>"; prossimoAssegnato = true; }
      azione = "<div class='meta'><div><div class='costo'>" + soldi(costo) + "</div><div class='durata'>⏱ " + durataBreve(tempoRicerca(r)) + "</div></div>" +
        "<button class='btn-verde' data-avvia-ricerca='" + r.id + "' " + (puoIniziare ? "" : "disabled") + ">" + (libero < 0 ? "BANCHI PIENI" : "AVVIA") + "</button></div>";
    }
    return "<div class='progetto " + classe + "'><div class='testata'>" +
      (r.effetto && r.effetto.sblocca ? "<span class='tag'>◔ REGOLA</span>" : "") +
      "<span class='nome'>" + escapeHtml(r.nome) + "</span>" + tag + "</div>" +
      "<div class='desc'>" + escapeHtml(r.desc) + "</div>" + azione + "</div>";
  }).join("");

  $("#pannelloRicerca").innerHTML =
    "<div style='text-align:right; color:var(--azzurro); font-weight:900; letter-spacing:.06em; margin-bottom:5px;'>" + S.ricercaCompletata.length + "/26 RICERCHE COMPLETATE</div>" +
    "<div class='testo-debole' style='margin-bottom:9px;'>Paga il costo in contanti, poi aspetta il timer: continua anche a gioco chiuso. Le ricerche restano valide a ogni ricostruzione della scala.</div>" +
    (scontoTempo || scontoCosto ? "<div style='margin-bottom:9px;'>" +
      (scontoTempo ? "<span class='pillola-bonus'>-" + scontoTempo + "% tempi di ricerca</span>" : "") +
      (scontoCosto ? "<span class='pillola-bonus'>-" + scontoCosto + "% costi di ricerca</span>" : "") + "</div>" : "") +
    "<div class='riga-banchi'>" + banchiHtml + "</div>" +
    "<div class='griglia-rami'>" + ramiHtml + "</div>" +
    "<div class='testo-debole' style='margin-bottom:10px;'>" + escapeHtml(ramo.desc) + "</div>" +
    "<div class='catena-progetti'>" + progettiHtml + "</div>";

  $$("#pannelloRicerca [data-ramo]").forEach(b => b.addEventListener("click", () => { ramoSelezionato = b.dataset.ramo; renderizzaRicerca(); }));
  $$("#pannelloRicerca [data-avvia-ricerca]").forEach(b => b.addEventListener("click", () => avviaRicerca(b.dataset.avviaRicerca)));
  $$("#pannelloRicerca [data-compera-banco]").forEach(b => b.addEventListener("click", () => {
    const quale = parseInt(b.dataset.comperaBanco, 10);
    const prezzo = quale === 1 ? 2500 : 6000;
    if (S.gemme < prezzo) { mostraToast("Gettoni insufficienti per questo banco."); return; }
    S.gemme -= prezzo;
    S.banchiSbloccati = quale + 1;
    salva();
    mostraToast("Banco " + (quale + 1) + " sbloccato! Ora puoi seguire più ricerche insieme.");
    renderizzaRicerca(); aggiornaIntestazione();
  }));
}

export function avviaRicerca(id) {
  const r = RICERCHE.find(x => x.id === id);
  if (!r) return;
  const libero = bancoLibero();
  if (libero < 0) { mostraToast("Nessun banco libero: aspetta la fine di una ricerca."); return; }
  const costo = costoRicerca(r);
  if (S.soldi < costo) { mostraToast("Fondi insufficienti: " + soldi(costo) + " necessari."); return; }
  S.soldi -= costo;
  const durata = tempoRicerca(r);
  S.banchi[libero] = { progettoId: id, inizioTs: Date.now(), fineTs: Date.now() + durata * 1000, durataSec: durata };
  salva();
  mostraToast("Ricerca avviata: " + r.nome + " (banco " + (libero + 1) + ")");
  renderizzaRicerca(); aggiornaIntestazione();
}

export function aggiornaTimerBanchi() {
  for (let k = 0; k < 3; k++) {
    const el = document.querySelector("[data-resta-banco='" + k + "']");
    const barra = document.querySelector("[data-barra-banco='" + k + "']");
    const b = S.banchi[k];
    if (el && b) {
      const rimasti = Math.max(0, (b.fineTs - Date.now()) / 1000);
      el.textContent = "⏱ " + durataBreve(rimasti);
      if (barra) barra.style.width = (clamp(1 - rimasti / Math.max(1, b.durataSec), 0, 1) * 100) + "%";
    }
  }
  controllaRicerche();
}