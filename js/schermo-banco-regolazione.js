/* ============================================================
   BANCO REGOLAZIONE — Sliders Miscel / Anticipo / Fasatura
   ============================================================ */
import { calcolaMotore } from "./calcolo.js";
import { aggiornaIntestazione, mostraToast } from "./comuni.js";
import { vaiSchermo } from "./navigazione.js";
import { selezionaRamo } from "./schermo-ricerca.js";
import { S, defMotore, regolazioneDi, salva, salvaTraUnPo, sbloccaValore } from "./stato.js";
import { $, $$, clamp, dec1, formattaCv, gauss } from "./util.js";

const PARAM = {
  miscela:  {nome:"MISCELA", unit:":1", min:9, max:20, step:0.1, fmt:v=>v.toFixed(1), optP:12.8, sigP:2.3, optE:15.4, sigE:2.9},
  anticipo: {nome:"ANTICIPO", unit:"°", min:0, max:40, step:1, fmt:v=>Math.round(v), optP:27, sigP:9.5, optE:23, sigE:10, unlock:"anticipo", branch:"accensione", reqName:"LUCE STROBOSCOPICA"},
  fasatura: {nome:"FASATURA", unit:"°", min:-12, max:12, step:1, fmt:v=>(v>0?"+":"")+Math.round(v), optP:5, sigP:7, optE:-2, sigE:8, unlock:"fasatura", branch:"distribuzione", reqName:"UTENSILI DI FASATURA"}
};

function drawTuneCurve(canvasId, key) {
  const cv = document.getElementById(canvasId);
  if (!cv) return;
  const ctx = cv.getContext("2d");
  const w = cv.width = cv.clientWidth;
  const h = cv.height = cv.clientHeight;
  const p = PARAM[key];
  ctx.clearRect(0,0,w,h);
  ctx.fillStyle = "#06121d"; ctx.fillRect(0,0,w,h);
  /* Power curve */
  ctx.beginPath();
  for (let x=0;x<=w;x++) {
    const v = p.min + (x/w)*(p.max-p.min);
    const fp = 0.72 + 0.5*gauss(v, p.optP, p.sigP);
    const y = h - (fp-0.5)/(1.2-0.5)*h*0.9;
    if (x===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
  }
  ctx.strokeStyle = "#55c7f5"; ctx.lineWidth=2; ctx.stroke();
  /* Efficiency curve */
  ctx.beginPath();
  for (let x=0;x<=w;x++) {
    const v = p.min + (x/w)*(p.max-p.min);
    const fe = 0.82 + 0.32*gauss(v, p.optE, p.sigE);
    const y = h - (fe-0.5)/(1.15-0.5)*h*0.9;
    if (x===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
  }
  ctx.strokeStyle = "#2ee89a"; ctx.lineWidth=2; ctx.stroke();
  /* Current value marker */
  const reg = regolazioneDi(S.motoreCorrente);
  const cx = (reg[key]-p.min)/(p.max-p.min)*w;
  ctx.strokeStyle = "#fff"; ctx.lineWidth=1; ctx.setLineDash([4,4]);
  ctx.beginPath(); ctx.moveTo(cx,0); ctx.lineTo(cx,h); ctx.stroke(); ctx.setLineDash([]);
  /* Optimal zone */
  const optX = (p.optP-p.min)/(p.max-p.min)*w;
  const optW = (p.sigP*2)/(p.max-p.min)*w;
  ctx.fillStyle = "rgba(46,232,154,0.15)";
  ctx.fillRect(optX-optW/2, 0, optW, h);
}

function renderTuneCard(key) {
  const p = PARAM[key];
  const reg = regolazioneDi(S.motoreCorrente);
  const unlocked = !p.unlock || sbloccaValore(p.unlock);
  const calc = calcolaMotore(S.motoreCorrente);
  const fp = p.fmt(reg[key]);
  return `
    <div class="pannello" style="margin-bottom:12px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <div class="tune-label">${p.nome} <span class="val">${fp}${p.unit}</span></div>
        ${!unlocked ? `<span class="tag" style="background:#3d1420;color:#ff7b7b;border-color:var(--red)">${p.reqName} richiesta</span>` : ''}
      </div>
      <div class="tune-track" id="track_${key}" style="touch-action:none;">
        <div class="tune-range power" id="rangeP_${key}"></div>
        <div class="tune-range eff" id="rangeE_${key}"></div>
        <div class="tune-handle" id="handle_${key}" data-param="${key}"></div>
        <div class="tune-optimal" id="opt_${key}"></div>
      </div>
      <canvas id="curve_${key}" width="300" height="60" style="width:100%;height:60px;margin-top:6px;"></canvas>
      <div style="display:flex;justify-content:space-between;font-size:9px;color:var(--text-dim);margin-top:4px;">
        <span>Potenza</span><span>Efficienza</span>
      </div>
    </div>
  `;
}

export function renderizzaRegolazione() {
  const i = S.motoreCorrente;
  const def = defMotore(i);
  const calc = calcolaMotore(i);
  const reg = regolazioneDi(i);

  $("#pannelloRegolazione").innerHTML = `
    <div class="pannello" style="margin-bottom:10px;">
      <div class="pannello-titolo">REGOLAZIONE BANCO PROVA</div>
      <div class="testo-debole">${escapeHtml(def.nome)} — CV target: ${formattaCv(def.obCv)} | Eff target: ${def.obEff}%</div>
      <div style="margin-top:8px;font-size:11px;">
        Potenza attuale: <b>${formattaCv(calc.cv)}</b> (${(calc.rapportoCv*100).toFixed(0)}%) |
        Efficienza: <b>${calc.eff.toFixed(1)}%</b> (${(calc.rapportoEff*100).toFixed(0)}%)
      </div>
    </div>
    ${Object.keys(PARAM).map(renderTuneCard).join("")}
  `;

  /* Init sliders */
  Object.keys(PARAM).forEach(key => {
    const p = PARAM[key];
    const track = $("#track_"+key);
    const handle = $("#handle_"+key);
    const rangeP = $("#rangeP_"+key);
    const rangeE = $("#rangeE_"+key);
    const opt = $("#opt_"+key);
    if (!track) return;

    const unlocked = !p.unlock || sbloccaValore(p.unlock);
    if (!unlocked) { track.style.opacity = 0.5; track.style.pointerEvents = "none"; }

    function updateVisual(v) {
      const pct = (v - p.min) / (p.max - p.min);
      handle.style.left = (pct*100) + "%";
      rangeP.style.width = (pct*100) + "%";
      rangeE.style.width = (pct*100) + "%";
      opt.style.left = ((p.optP-p.min)/(p.max-p.min)*100) + "%";
      opt.style.width = ((p.sigP*2)/(p.max-p.min)*100) + "%";
      drawTuneCurve("curve_"+key, key);
    }

    updateVisual(reg[key]);

    let dragging = false;
    track.addEventListener("pointerdown", e => {
      if (!unlocked) return;
      dragging = true;
      try { track.setPointerCapture(e.pointerId); } catch(e) {}
      onMove(e);
    });
    track.addEventListener("pointermove", onMove);
    track.addEventListener("pointerup", () => { dragging=false; salva(); });
    track.addEventListener("pointercancel", () => { dragging=false; });

    function onMove(e) {
      if (!dragging) return;
      const rect = track.getBoundingClientRect();
      const pct = clamp((e.clientX - rect.left)/rect.width, 0, 1);
      const v = Math.round((p.min + pct*(p.max-p.min))/p.step)*p.step;
      if (v !== reg[key]) {
        reg[key] = v;
        updateVisual(v);
        aggiornaLetture();
      }
    }
  });

  aggiornaLetture();
  drawTuneCurve("curve_miscela", "miscela");
  drawTuneCurve("curve_anticipo", "anticipo");
  drawTuneCurve("curve_fasatura", "fasatura");
}

function aggiornaLetture() {
  const i = S.motoreCorrente;
  const calc = calcolaMotore(i);
  const reg = regolazioneDi(i);
  Object.keys(PARAM).forEach(key => {
    const el = $("#val_"+key) || document.querySelector(`[data-param="${key}"] ~ .tune-label .val`);
    if (el) el.textContent = PARAM[key].fmt(reg[key]) + PARAM[key].unit;
  });
  /* Update header */
  aggiornaIntestazione(calc);
}

function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }