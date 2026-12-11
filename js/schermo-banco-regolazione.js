/* ============================================================
   BANCO REGOLAZIONE — Design originale V1
   ============================================================ */
import { calcolaMotore } from "./calcolo.js";
import { aggiornaIntestazione, mostraToast } from "./comuni.js";
import { vaiSchermo } from "./navigazione.js";
import { selezionaRamo } from "./schermo-ricerca.js";
import { S, defMotore, regolazioneDi, salva, salvaTraUnPo, sbloccaValore } from "./stato.js";
import { $, $$, clamp, dec1, formattaCv, gauss } from "./util.js";

const PARAM_REGOLAZIONE = {
  miscela:  { nome: "MISCELA", unita: ":1", min: 9, max: 20, passo: 0.1, mostra: v => dec1(v), optP: 12.8, sigP: 2.3, optE: 15.4, sigE: 2.9 },
  anticipo: { nome: "ANTICIPO DI ACCENSIONE", unita: "°", min: 0, max: 40, passo: 1, mostra: v => String(Math.round(v)), optP: 27, sigP: 9.5, optE: 23, sigE: 10, sblocco: "anticipo", ramo: "accensione", requisitoNome: "LUCE STROBOSCOPICA" },
  fasatura: { nome: "FASATURA DELLE CAMME", unita: "°", min: -12, max: 12, passo: 1, mostra: v => (v > 0 ? "+" : "") + String(Math.round(v)), optP: 5, sigP: 7, optE: -2, sigE: 8, sblocco: "fasatura", ramo: "distribuzione", requisitoNome: "UTENSILI DI FASATURA" }
};

function disegnaCurvaRegolazione(canvasId, chiave) {
  const cv = document.getElementById(canvasId);
  if (!cv) return;
  const ctx = cv.getContext("2d");
  const w = cv.width = cv.clientWidth;
  const h = cv.height = cv.clientHeight;
  const p = PARAM_REGOLAZIONE[chiave];
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#06121d"; ctx.fillRect(0, 0, w, h);
  /* Power curve */
  ctx.beginPath();
  for (let x = 0; x <= w; x++) {
    const v = p.min + (x / w) * (p.max - p.min);
    const fp = 0.55 + 0.62 * gauss(v, p.optP, p.sigP);
    const y = h - (fp - 0.5) / (1.17 - 0.5) * h * 0.9;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = "#55c7f5"; ctx.lineWidth = 2; ctx.stroke();
  /* Efficiency curve */
  ctx.beginPath();
  for (let x = 0; x <= w; x++) {
    const v = p.min + (x / w) * (p.max - p.min);
    const fe = 0.62 + 0.55 * gauss(v, p.optE, p.sigE);
    const y = h - (fe - 0.5) / (1.17 - 0.5) * h * 0.9;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = "#2ee89a"; ctx.lineWidth = 2; ctx.stroke();
  /* Current value marker */
  const reg = regolazioneDi(S.motoreCorrente);
  const cx = (reg[chiave] - p.min) / (p.max - p.min) * w;
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
  ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, h); ctx.stroke(); ctx.setLineDash([]);
  /* Optimal zone */
  const optX = (p.optP - p.min) / (p.max - p.min) * w;
  const optW = (p.sigP * 2) / (p.max - p.min) * w;
  ctx.fillStyle = "rgba(46,232,154,0.15)";
  ctx.fillRect(optX - optW / 2, 0, optW, h);
}

function cartaRegolazioneHtml(chiave) {
  const p = PARAM_REGOLAZIONE[chiave];
  const reg = regolazioneDi(S.motoreCorrente);
  const unlocked = !p.sblocco || sbloccaValore(p.sblocco);
  return "<div class='carta-regolazione'>" +
    "<div class='tune-label'>" + p.nome + " <span class='val' id='valore_" + chiave + "'>" + p.mostra(reg[chiave]) + "<small> " + p.unita + "</small></span></div>" +
    "<div class='tune-track' id='track_" + chiave + "' data-param='" + chiave + "' style='touch-action:none;'>" +
    "  <div class='tune-range power' id='rangeP_" + chiave + "'></div>" +
    "  <div class='tune-range eff' id='rangeE_" + chiave + "'></div>" +
    "  <div class='tune-handle' id='handle_" + chiave + "' data-param='" + chiave + "'></div>" +
    "  <div class='tune-optimal' id='opt_" + chiave + "'></div>" +
    "</div>" +
    "<canvas id='curva_" + chiave + "' width='300' height='60' style='width:100%;height:60px;margin-top:6px;'></canvas>" +
    "<div class='avviso-param' id='avviso_" + chiave + "'></div>" +
    (!unlocked ? "<div class='testo-debole' style='text-align:center;margin-top:6px;'>🔒 Sbloccabile completando la ricerca <b>" + p.requisitoNome + "</b> nel ramo <b>" + p.ramo + "</b></div>" : "") +
    "</div>";
}

export function renderizzaRegolazione() {
  const i = S.motoreCorrente;
  const def = defMotore(i);
  const calc = calcolaMotore(i);
  const pann = $("#pannelloRegolazione");
  if (!pann) return;
  pann.innerHTML =
    "<div class='pannello'>" +
    "  <div class='pannello-titolo'>Obiettivi al banco · al limite di giri <span class='pillola-battito " + (calc.battito ? "attivo" : "") + "' id='pillBattito'><i></i>BATTITO" + (calc.battito ? " IN TESTA!" : "") + "</span></div>" +
    "  <div class='riga-obiettivi'>" +
    "    <div class='obiettivo-banco'><div class='etichetta'><span class='cerchio-obiettivo " + (calc.rapportoCv >= 1 ? "raggiunto" : "") + "' id='cerchioPotenza'>" + (calc.rapportoCv >= 1 ? "✓" : "") + "</span>POTENZA</div>" +
    "      <div class='valori'><b id='valPotenza'>" + formattaCv(calc.cv) + "</b> <span>/ " + formattaCv(def.obCv) + " CV</span></div>" +
    "      <div class='barra-sottile'><i id='barraPotenzaBanco' style='width:" + clamp(calc.rapportoCv * 100, 0, 100) + "%'></i></div></div>" +
    "    <div class='obiettivo-banco'><div class='etichetta'><span class='cerchio-obiettivo " + (calc.rapportoEff >= 1 ? "raggiunto" : "") + "' id='cerchioEfficienza'>" + (calc.rapportoEff >= 1 ? "✓" : "") + "</span>EFFICIENZA</div>" +
    "      <div class='valori'><b class='verde-t' id='valEfficienza'>" + dec1(calc.eff) + "%</b> <span>/ " + dec1(def.obEff) + "%</span></div>" +
    "      <div class='barra-sottile verde'><i id='barraEfficienzaBanco' style='width:" + clamp(calc.rapportoEff * 100, 0, 100) + "%'></i></div></div>" +
    "  </div>" +
    "  <div class='riga-bottoni' style='margin-top:10px; align-items:center;'><div style='border:1.5px dashed var(--border); border-radius:12px; padding:10px 12px; font-size:13px; color:#cfe5f2; text-align:center;'>Trascina ogni cursore nella banda verde.</div>" +
    "  <button class='btn-scuro' id='btnAutoRegolazione-BANCO' style='color:var(--azzurro); border-color:var(--azzurro);'>🔧 AUTO-REGOLAZIONE</button></div>" +
    "</div>" +
    cartaRegolazioneHtml("miscela") +
    cartaRegolazioneHtml("anticipo") +
    cartaRegolazioneHtml("fasatura");

  /* collega eventi */
  $$("#pannelloRegolazione [data-passo]").forEach(b => b.addEventListener("click", () => {
    const [chiave, segno] = b.dataset.passo.split(":");
    const p = PARAM_REGOLAZIONE[chiave];
    const reg = regolazioneDi(S.motoreCorrente);
    reg[chiave] = clamp(Math.round((reg[chiave] + parseInt(segno, 10) * p.passo) * 10) / 10, p.min, p.max);
    const sc = document.getElementById("scivolo_" + chiave);
    if (sc) sc.value = reg[chiave];
    aggiornaLettureRegolazione();
    salvaTraUnPo();
  }));

  for (const chiave of ["miscela", "anticipo", "fasatura"]) {
    const sc = document.getElementById("scivolo_" + chiave);
    if (sc) sc.addEventListener("input", () => {
      const p = PARAM_REGOLAZIONE[chiave];
      regolazioneDi(S.motoreCorrente)[chiave] = clamp(parseFloat(sc.value), p.min, p.max);
      aggiornaLettureRegolazione();
      salvaTraUnPo();
    });
  }

  const btnAuto = document.getElementById("btnAutoRegolazione-BANCO");
  if (btnAuto) btnAuto.addEventListener("click", () => {
    const reg = regolazioneDi(S.motoreCorrente);
    reg.miscela = 13.9;
    if (sbloccaValore("anticipo")) reg.anticipo = 26;
    if (sbloccaValore("fasatura")) reg.fasatura = 3;
    salva();
    renderizzaRegolazione();
    mostraToast("Regolazione automatica applicata: cerca il miglior compromesso potenza/efficienza.");
  });

  $$("#pannelloRegolazione [data-vai-ricerca]").forEach(b => b.addEventListener("click", () => {
    selezionaRamo(b.dataset.vaiRicerca);
    vaiSchermo("ricerca");
  }));

  aggiornaLettureRegolazione();
}

export function aggiornaLettureRegolazione() {
  const i = S.motoreCorrente;
  const def = defMotore(i);
  const calc = calcolaMotore(i);
  const reg = regolazioneDi(i);

  for (const chiave of ["miscela", "anticipo", "fasatura"]) {
    const el = document.getElementById("valore_" + chiave);
    if (el) el.innerHTML = PARAM_REGOLAZIONE[chiave].mostra(reg[chiave]) + "<small> " + PARAM_REGOLAZIONE[chiave].unita + "</small>";
    const avviso = document.getElementById("avviso_" + chiave);
    if (avviso) {
      if (chiave === "miscela") {
        avviso.textContent = reg.miscela < 12 ? "MISCELA RICCA" : reg.miscela > 17 ? "MISCELA MAGRA" : (calc.sottosistemi.miscela < 0.25 ? "SERVONO COMPONENTI" : "");
        avviso.style.color = reg.miscela >= 12 && reg.miscela <= 17 ? "var(--ambra)" : "var(--red)";
      } else if (chiave === "anticipo") {
        avviso.textContent = calc.battito ? "BATTITO IN TESTA!" : "";
        avviso.style.color = "var(--red)";
      }
    }
    disegnaCurvaRegolazione("curva_" + chiave, chiave);
  }

  const vp = $("#valPotenza"); if (vp) vp.textContent = formattaCv(calc.cv);
  const ve = $("#valEfficienza"); if (ve) ve.textContent = dec1(calc.eff) + "%";
  const bp = $("#barraPotenzaBanco"); if (bp) bp.style.width = clamp(calc.rapportoCv * 100, 0, 100) + "%";
  const be = $("#barraEfficienzaBanco"); if (be) be.style.width = clamp(calc.rapportoEff * 100, 0, 100) + "%";
  const cp = $("#cerchioPotenza"); if (cp) { cp.className = "cerchio-obiettivo" + (calc.rapportoCv >= 1 ? " raggiunto" : ""); cp.textContent = calc.rapportoCv >= 1 ? "✓" : ""; }
  const ce = $("#cerchioEfficienza"); if (ce) { ce.className = "cerchio-obiettivo" + (calc.rapportoEff >= 1 ? " raggiunto" : ""); ce.textContent = calc.rapportoEff >= 1 ? "✓" : ""; }
  const pill = $("#pillBattito");
  if (pill) { pill.classList.toggle("attivo", calc.battito); pill.innerHTML = "<i></i>BATTITO" + (calc.battito ? " IN TESTA!" : ""); }
  aggiornaIntestazione(calc);
}

/* Inizializzazione slider - chiamata da renderizzaRegolazione dopo innerHTML */
export function initSliderRegolazione() {
  for (const chiave of ["miscela", "anticipo", "fasatura"]) {
    const p = PARAM_REGOLAZIONE[chiave];
    const track = document.getElementById("track_" + chiave);
    const handle = document.getElementById("handle_" + chiave);
    const rangeP = document.getElementById("rangeP_" + chiave);
    const rangeE = document.getElementById("rangeE_" + chiave);
    const opt = document.getElementById("opt_" + chiave);
    if (!track) continue;

    const unlocked = !p.sblocco || (typeof sbloccaValore === "function" ? sbloccaValore(p.sblocco) : false);
    if (!unlocked) { track.style.opacity = 0.5; track.style.pointerEvents = "none"; }

    function updateVisual(v) {
      const pct = (v - p.min) / (p.max - p.min);
      handle.style.left = (pct * 100) + "%";
      rangeP.style.width = (pct * 100) + "%";
      rangeE.style.width = (pct * 100) + "%";
      opt.style.left = ((p.optP - p.min) / (p.max - p.min) * 100) + "%";
      opt.style.width = ((p.sigP * 2) / (p.max - p.min) * 100) + "%";
      disegnaCurvaRegolazione("curva_" + chiave, chiave);
    }

    updateVisual(regolazioneDi(S.motoreCorrente)[chiave]);

    let dragging = false;
    track.addEventListener("pointerdown", e => {
      if (!unlocked) return;
      dragging = true;
      try { track.setPointerCapture(e.pointerId); } catch (e) { }
      onMove(e);
    });
    track.addEventListener("pointermove", onMove);
    track.addEventListener("pointerup", () => { dragging = false; salva(); });
    track.addEventListener("pointercancel", () => { dragging = false; });

    function onMove(e) {
      if (!dragging) return;
      const rect = track.getBoundingClientRect();
      const pct = clamp((e.clientX - rect.left) / rect.width, 0, 1);
      const v = Math.round((p.min + pct * (p.max - p.min)) / p.passo) * p.passo;
      if (v !== regolazioneDi(S.motoreCorrente)[chiave]) {
        regolazioneDi(S.motoreCorrente)[chiave] = v;
        updateVisual(v);
        aggiornaLettureRegolazione();
      }
    }
  }
}