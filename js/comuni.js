/* ============================================================
   COMUNI — HUD, Modali, Toast, Obiettivi, Pass, Ruota (V1)
   ============================================================ */
import { calcolaMotore } from "./calcolo.js";
import { OBIETTIVI, PASS_LIVELLI, PREMI_CALENDARIO } from "./dati.js";
import { S, defMotore, salva, salvaTraUnPo } from "./stato.js";
import { $, $$, chiaveData, clamp, escapeHtml, formattaIntero, numeroRomano, soldi } from "./util.js";

/* ------- HUD Intestazione ------- */
export function aggiornaIntestazione(calc) {
  calc = calc || calcolaMotore(S.motoreCorrente);
  const def = defMotore(S.motoreCorrente);
  $("#uiTrofei").textContent = formattaIntero(S.trofei);
  $("#uiGemme").textContent = formattaIntero(S.gemme);
  $("#uiSoldi").textContent = soldi(S.soldi);
  let nome = def.nome;
  if (S.prestigio > 0) nome += " Mk " + numeroRomano(S.prestigio + 1);
  $("#uiNomeMotore").textContent = nome;
  $("#uiReddito").innerHTML = soldi(calc.reddito) + " <span>/min</span>";
}

/* ------- Toast ------- */
let timerToast = null;
export function mostraToast(testo) {
  const t = $("#toast");
  t.textContent = testo;
  t.classList.add("show");
  if (timerToast) clearTimeout(timerToast);
  timerToast = setTimeout(() => t.classList.remove("show"), 2600);
}

/* ------- Modali ------- */
export function apriModale(html) {
  const root = $("#radiceModale");
  root.innerHTML = "<div class='modal-backdrop'></div><div class='modal-panel'>" + html + "</div>";
  root.querySelector(".modal-close")?.addEventListener("click", chiudiModale);
  root.querySelector(".modal-backdrop")?.addEventListener("click", chiudiModale);
}
export function chiudiModale() { $("#radiceModale").innerHTML = ""; }

/* ------- Ricompense ------- */
export function applicaRicompense(r) {
  if (r.soldi) { S.soldi += r.soldi; mostraToast("+" + soldi(r.soldi)); }
  if (r.gemme) { S.gemme += r.gemme; mostraToast("+" + r.gemme + " ◆"); }
  if (r.chiavi) { Object.keys(r.chiavi).forEach(k => S.chiavi[k] = (S.chiavi[k] || 0) + r.chiavi[k]); }
  if (r.carte) { Object.keys(r.carte).forEach(k => S.carte[k] = (S.carte[k] || 0) + r.carte[k]); }
  if (r.trofei) { S.trofei += r.trofei; }
  if (r.xp) { aggiungiEsperienzaPass(r.xp); }
  salva();
}
export function testoRicompense(r) {
  const parts = [];
  if (r.soldi) parts.push("+" + soldi(r.soldi));
  if (r.gemme) parts.push("+" + r.gemme + " ◆");
  if (r.chiavi) parts.push(Object.entries(r.chiavi).map(([k, v]) => v + " χ " + k).join(", "));
  if (r.carte) parts.push(Object.entries(r.carte).map(([k, v]) => v + "× " + k).join(", "));
  if (r.trofei) parts.push("+" + r.trofei + " 🏆");
  return parts.join(" · ");
}

/* ------- Giorno / Obiettivi ------- */
export function controllaGiorno() {
  const oggi = chiaveData();
  if (S.obiettivi.data !== oggi) {
    S.obiettivi = { data: oggi, valori: { giri: 0, componenti: 0, gare: 0, casse: 0 }, riscossi: {} };
    S.calendario.giorno = (S.calendario.dataUltimoRiscatto === oggi) ? S.calendario.giorno : Math.min(S.calendario.giorno + 1, PREMI_CALENDARIO.length);
    S.regaloGratuitoTs = 0; S.cassaExtra = { data: "", usate: 0 };
  }
}
export function aggiungiObiettivo(tipo, val = 1) {
  if (!S.obiettivi.valori[tipo]) return;
  S.obiettivi.valori[tipo] = Math.min(S.obiettivi.valori[tipo] + val, OBIETTIVI.find(o => o.id === tipo)?.soglia || 999);
  aggiornaBarraObiettivi();
}
export function aggiornaBarraObiettivi() {
  const bar = $("#barraObiettivi");
  if (!bar) return;
  const completati = Object.entries(S.obiettivi.valori).filter(([k, v]) => v >= (OBIETTIVI.find(o => o.id === k)?.soglia || 999)).length;
  if (completati === 0) { bar.innerHTML = ""; return; }
  bar.innerHTML = "<b>" + completati + "/4</b> obiettivi pronti <button class='btn-verde' id='btnApriObiettivi' style='padding:4px 10px;font-size:11px;'>RISCUOTI</button>";
  $("#btnApriObiettivi")?.addEventListener("click", apriModaleObiettivi);
}

export function apriModaleObiettivi() {
  let html = "<div class='modal-header'><div class='modal-title'>Obiettivi Giornalieri</div><button class='modal-close'>✕</button></div><div class='modal-body'>";
  OBIETTIVI.forEach(o => {
    const val = S.obiettivi.valori[o.id] || 0;
    const done = val >= o.soglia;
    const claimed = S.obiettivi.riscossi[o.id];
    html += "<div class='pannello' style='margin:8px 0;opacity:" + (claimed ? 0.5 : 1) + "'>" +
      "<div style='display:flex;justify-content:space-between;align-items:center'>" +
      "<div><b>" + escapeHtml(o.nome) + "</b><br><span style='font-size:11px;color:var(--text-dim)'>" + val + "/" + o.soglia + "</span></div>" +
      "<div style='text-align:right'>" + (done && !claimed ? "<button class='btn-verde' data-riscatta='" + o.id + "' style='padding:4px 10px;font-size:11px;'>RISCUOTI</button>" : claimed ? "<span style='color:var(--green)'>✓ Riscosso</span>" : "") + "</div>" +
      "</div></div>";
  });
  html += "<div style='margin-top:12px;padding-top:10px;border-top:1px solid var(--border)'><b>Premio Calendario</b> (Giorno " + S.calendario.giorno + ")</div>";
  html += "</div>";
  apriModale(html);
  $$("#radiceModale [data-riscatta]").forEach(b => b.addEventListener("click", () => riscattaObiettivo(b.dataset.riscatta)));
  const cal = PREMI_CALENDARIO[Math.min(S.calendario.giorno - 1, PREMI_CALENDARIO.length - 1)];
  if (cal && !S.calendario.dataUltimoRiscatto.includes(chiaveData())) {
    const btn = document.createElement("button");
    btn.className = "btn-verde"; btn.style.marginTop = "10px"; btn.textContent = "RISCATTA PREMIO GIORNALIERO";
    btn.onclick = () => { cal.premio.forEach(p => applicaRicompense(p)); S.calendario.dataUltimoRiscatto = chiaveData(); chiudiModale(); apriModaleObiettivi(); };
    $("#radiceModale .modal-body").appendChild(btn);
  }
}
function riscattaObiettivo(id) {
  const o = OBIETTIVI.find(x => x.id === id); if (!o) return;
  o.premio.forEach(p => applicaRicompense(p));
  S.obiettivi.riscossi[id] = true; salva(); apriModaleObiettivi(); aggiornaBarraObiettivi();
}

/* ------- Pass Stagionale ------- */
export function aggiungiEsperienzaPass(xp) {
  S.pass.esperienza += xp;
  while (true) {
    const lv = PASS_LIVELLI.find(p => p.livello === S.pass.livello + 1);
    if (!lv || S.pass.esperienza < lv.soglia) break;
    S.pass.livello++;
    lv.premio.forEach(p => applicaRicompense(p));
    mostraToast("Livello Pass " + S.pass.livello + "!");
  }
}
export function apriModalePass() {
  let html = "<div class='modal-header'><div class='modal-title'>Pass Stagionale</div><button class='modal-close'>✕</button></div><div class='modal-body'>";
  html += "<div class='pillola-bonus'>XP: " + S.pass.esperienza + "</div>";
  PASS_LIVELLI.forEach(p => {
    const done = S.pass.livello >= p.livello;
    const claimed = S.pass.riscossi.includes(p.livello);
    html += "<div class='pannello' style='margin:8px 0;opacity:" + (claimed ? 0.5 : 1) + "'>" +
      "<div style='display:flex;justify-content:space-between;align-items:center'>" +
      "<div><b>Livello " + p.livello + "</b> <span style='color:var(--text-dim)'>" + p.soglia + " XP</span></div>" +
      "<div>" + (done && !claimed ? "<button class='btn-verde' data-pass='" + p.livello + "' style='padding:4px 10px;font-size:11px;'>RISCUOTI</button>" : claimed ? "<span style='color:var(--green)'>✓</span>" : "<span style='color:var(--text-dim)'>Bloccato</span>") + "</div>" +
      "</div></div>";
  });
  html += "</div>";
  apriModale(html);
  $$("#radiceModale [data-pass]").forEach(b => b.addEventListener("click", () => {
    const lv = parseInt(b.dataset.pass); const p = PASS_LIVELLI.find(x => x.livello === lv);
    p.premio.forEach(r => applicaRicompense(r)); S.pass.riscossi.push(lv); salva(); apriModalePass();
  }));
}

/* ------- Ruota della fortuna ------- */
export function giraRuota() {
  const premi = [
    { tipo: "soldi", val: Math.round(calcolaMotore(S.motoreCorrente).reddito * 30) },
    { tipo: "gemme", val: 50 }, { tipo: "gemme", val: 100 },
    { tipo: "chiavi", val: { grigia: 1 } }, { tipo: "chiavi", val: { viola: 1 } },
    { tipo: "carte", val: { [["comune", "rara", "epica"][Math.floor(Math.random() * 3)]]: 1 } },
    { tipo: "xp", val: 500 }
  ];
  const vincita = premi[Math.floor(Math.random() * premi.length)];
  applicaRicompense(vincita);
  mostraToast("Ruota: " + testoRicompense(vincita));
}

/* ------- Attività (Obiettivi + Pass + Calendario + Ruota) ------- */
export function apriModaleAttivita() {
  let html = "<div class='modal-header'><div class='modal-title'>Attività</div><button class='modal-close'>✕</button></div><div class='modal-body'>";
  html += "<button class='btn-verde' id='btnApriObiettivi' style='width:100%;margin-bottom:8px;'>Obiettivi Giornalieri (" + Object.values(S.obiettivi.valori).filter(v => v > 0).length + "/4)</button>";
  html += "<button class='btn-viola' id='btnApriPass' style='width:100%;margin-bottom:8px;'>Pass Stagionale (Lv " + (S.pass.livello || 0) + ")</button>";
  html += "<button class='btn-scuro' id='btnGiraRuota' style='width:100%;margin-bottom:8px;'>🎰 Gira la Ruota</button>";
  html += "<div style='margin-top:12px;padding-top:10px;border-top:1px solid var(--border)'><b>Premio Giornaliero</b> - Giorno " + S.calendario.giorno + "</div>";
  html += "</div>";
  apriModale(html);
  $("#btnApriObiettivi")?.addEventListener("click", () => { chiudiModale(); apriModaleObiettivi(); });
  $("#btnApriPass")?.addEventListener("click", () => { chiudiModale(); apriModalePass(); });
  $("#btnGiraRuota")?.addEventListener("click", () => { giraRuota(); });
}