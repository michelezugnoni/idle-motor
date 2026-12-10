/* Modulo schermo-banco-regolazione.js — Motori Idle (replica in italiano) */
import { calcolaMotore } from "./calcolo.js";
import { aggiornaIntestazione, mostraToast } from "./comuni.js";
import { vaiSchermo } from "./navigazione.js";
import { selezionaRamo } from "./schermo-ricerca.js";
import { S, defMotore, regolazioneDi, salva, salvaTraUnPo, sbloccaValore } from "./stato.js";
import { $, $$, clamp, dec1, formattaCv, gauss } from "./util.js";

/* ---------- BANCO: regolazione ---------- */
const PARAM_REGOLAZIONE = {
  miscela:  {nome:"MISCELA", unita:":1", min:9, max:20, passo:0.2, mostra:v=>dec1(v), optP:12.8, sigP:2.3, optE:15.4, sigE:2.9},
  anticipo: {nome:"ANTICIPO DI ACCENSIONE", unita:"°", min:0, max:40, passo:1, mostra:v=>String(Math.round(v)), optP:27, sigP:9.5, optE:23, sigE:10, sblocco:"anticipo", ramo:"accensione", requisitoNome:"LUCE STROBOSCOPICA"},
  fasatura: {nome:"FASATURA DELLE CAMME", unita:"°", min:-12, max:12, passo:1, mostra:v=>(v>0?"+":"")+String(Math.round(v)), optP:5, sigP:7, optE:-2, sigE:8, sblocco:"fasatura", ramo:"distribuzione", requisitoNome:"UTENSILI DI FASATURA"}
};
function disegnaCurvaRegolazione(canvasId, chiave){
  const cv = document.getElementById(canvasId);
  if(!cv) return;
  const c = cv.getContext("2d");
  const W = cv.width, H = cv.height;
  const p = PARAM_REGOLAZIONE[chiave];
  const reg = regolazioneDi(S.motoreCorrente);
  const valore = reg[chiave];
  c.clearRect(0,0,W,H);
  c.strokeStyle = "rgba(85,199,245,.13)"; c.lineWidth = 1;
  for(let x = 50; x < W-30; x += 52){ c.beginPath(); c.moveTo(x,12); c.lineTo(x,H-30); c.stroke(); }
  for(let y = 20; y < H-20; y += 28){ c.beginPath(); c.moveTo(30,y); c.lineTo(W-24,y); c.stroke(); }
  const xDi = (v) => 34 + (v-p.min)/(p.max-p.min)*(W-84);
  /* banda verde centrale */
  const centroBanda = (p.optP + p.optE)/2;
  const largBanda = (p.max-p.min)*0.16;
  c.fillStyle = "rgba(46,232,154,.12)";
  c.fillRect(xDi(centroBanda-largBanda/2), 12, xDi(centroBanda+largBanda/2)-xDi(centroBanda-largBanda/2), H-42);
  const curva = (opt, sig, colore) => {
    c.strokeStyle = colore; c.lineWidth = 4; c.beginPath();
    for(let px = 34; px <= W-50; px += 3){
      const v = p.min + (px-34)/(W-84)*(p.max-p.min);
      const y = H-36 - gauss(v,opt,sig)*(H-64);
      if(px === 34) c.moveTo(px,y); else c.lineTo(px,y);
    }
    c.stroke();
  };
  curva(p.optP, p.sigP, "#55c7f5");
  curva(p.optE, p.sigE, "#2ee89a");
  const xVal = xDi(valore);
  c.strokeStyle = "rgba(207,229,242,.7)"; c.lineWidth = 2;
  c.beginPath(); c.moveTo(xVal, 12); c.lineTo(xVal, H-28); c.stroke();
  const yP = H-36 - gauss(valore,p.optP,p.sigP)*(H-64);
  const yE = H-36 - gauss(valore,p.optE,p.sigE)*(H-64);
  c.fillStyle = "#55c7f5"; c.beginPath(); c.arc(xVal,yP,7,0,Math.PI*2); c.fill();
  c.fillStyle = "#2ee89a"; c.beginPath(); c.arc(xVal,yE,7,0,Math.PI*2); c.fill();
  c.fillStyle = "#eaf6ff"; c.strokeStyle = "#55c7f5"; c.lineWidth = 4;
  c.beginPath(); c.arc(xVal, H-24, 13, 0, Math.PI*2); c.fill(); c.stroke();
}
function cartaRegolazioneHtml(chiave){
  const p = PARAM_REGOLAZIONE[chiave];
  const reg = regolazioneDi(S.motoreCorrente);
  const sbloccata = !p.sblocco || sbloccaValore(p.sblocco);
  if(!sbloccata){
    return "<div class='carta-regolazione bloccata' style='background:repeating-linear-gradient(-45deg, rgba(255,255,255,.015) 0 14px, transparent 14px 28px), var(--pannello);'>" +
      "<div class='testata-regolazione'><span class='nome-reg'>" + p.nome + "</span><span style='color:#7fa3b8;'>—</span></div>" +
      "<div class='riga-obiettivo' style='margin:0; background:transparent; border-style:dashed;'><div class='testi' style='font-size:13.5px;'>🔬 Ricerca <b style='color:var(--azzurro);'>" + p.requisitoNome + "</b> nel laboratorio per sbloccare questa regolazione.</div>" +
      "<button class='btn-sblocco' data-vai-ricerca='" + p.ramo + "'>RICERCA ▶</button></div></div>";
  }
  return "<div class='carta-regolazione'>" +
    "<div class='testata-regolazione'><span class='nome-reg'>" + p.nome + "</span>" +
    "<span class='avviso-parti' id='avviso_" + chiave + "'></span>" +
    "<span class='valore-reg' id='valore_" + chiave + "'>" + p.mostra(reg[chiave]) + "<small> " + p.unita + "</small></span></div>" +
    "<canvas class='grafico-regolazione' id='curva_" + chiave + "' width='720' height='264'></canvas>" +
    "<div class='riga-scivolo'><button class='btn-passo' data-passo='" + chiave + ":-1'>−</button>" +
    "<input type='range' class='scivolo' id='scivolo_" + chiave + "' min='" + p.min + "' max='" + p.max + "' step='" + p.passo + "' value='" + reg[chiave] + "'>" +
    "<button class='btn-passo' data-passo='" + chiave + ":1'>+</button></div>" +
    "<div class='scala-reg'><span>" + p.mostra(p.min) + p.unita + "</span><span>banda ottima al centro</span><span>" + p.mostra(p.max) + p.unita + "</span></div></div>";
}
function renderizzaRegolazione(){
  const i = S.motoreCorrente;
  const def = defMotore(i);
  const calc = calcolaMotore(i);
  const pann = $("#pannelloRegolazione");
  if(!pann) return;
  pann.innerHTML =
    "<div class='pannello'>" +
      "<div class='pannello-titolo'>Obiettivi al banco · al limite di giri <span class='pillola-battito " + (calc.battito ? "attivo":"") + "' id='pillBattito'><i></i>BATTITO" + (calc.battito ? " IN TESTA!" : "") + "</span></div>" +
      "<div class='riga-obiettivi'>" +
        "<div class='obiettivo-banco'><div class='etichetta'><span class='cerchio-obiettivo " + (calc.rapportoCv>=1?"raggiunto":"") + "' id='cerchioPotenza'>" + (calc.rapportoCv>=1?"✓":"") + "</span>POTENZA</div>" +
          "<div class='valori'><b id='valPotenza'>" + formattaCv(calc.cv) + "</b> <span>/ " + formattaCv(def.obCv) + " CV</span></div>" +
          "<div class='barra-sottile'><i id='barraPotenzaBanco' style='width:"+clamp(calc.rapportoCv*100,0,100)+"%'></i></div></div>" +
        "<div class='obiettivo-banco'><div class='etichetta'><span class='cerchio-obiettivo " + (calc.rapportoEff>=1?"raggiunto":"") + "' id='cerchioEfficienza'>" + (calc.rapportoEff>=1?"✓":"") + "</span>EFFICIENZA</div>" +
          "<div class='valori'><b class='verde-t' id='valEfficienza'>" + dec1(calc.eff) + "%</b> <span>/ " + dec1(def.obEff) + "%</span></div>" +
          "<div class='barra-sottile verde'><i id='barraEfficienzaBanco' style='width:"+clamp(calc.rapportoEff*100,0,100)+"%'></i></div></div>" +
      "</div>" +
      "<div class='riga-bottoni' style='margin-top:10px; align-items:center;'><div style='border:1.5px dashed var(--bordo); border-radius:12px; padding:10px 12px; font-size:13px; color:#cfe5f2; text-align:center;'>Trascina ogni cursore nella banda verde.</div>" +
      "<button class='btn-scuro' id='btnAutoRegolazione-BANCO' style='color:var(--azzurro); border-color:var(--azzurro);'>🔧 AUTO-REGOLAZIONE</button></div>" +
    "</div>" +
    cartaRegolazioneHtml("miscela") +
    cartaRegolazioneHtml("anticipo") +
    cartaRegolazioneHtml("fasatura");
  /* collega eventi */
  $$("#pannelloRegolazione [data-passo]").forEach(b => b.addEventListener("click", () => {
    const [chiave, segno] = b.dataset.passo.split(":");
    const p = PARAM_REGOLAZIONE[chiave];
    const reg = regolazioneDi(S.motoreCorrente);
    reg[chiave] = clamp(Math.round((reg[chiave] + parseInt(segno,10)*p.passo)*10)/10, p.min, p.max);
    const sc = document.getElementById("scivolo_" + chiave);
    if(sc) sc.value = reg[chiave];
    aggiornaLettureRegolazione();
    salvaTraUnPo();
  }));
  for(const chiave of ["miscela","anticipo","fasatura"]){
    const sc = document.getElementById("scivolo_" + chiave);
    if(sc) sc.addEventListener("input", () => {
      const p = PARAM_REGOLAZIONE[chiave];
      regolazioneDi(S.motoreCorrente)[chiave] = clamp(parseFloat(sc.value), p.min, p.max);
      aggiornaLettureRegolazione();
      salvaTraUnPo();
    });
  }
  const btnAuto = document.getElementById("btnAutoRegolazione-BANCO");
  if(btnAuto) btnAuto.addEventListener("click", () => {
    const reg = regolazioneDi(S.motoreCorrente);
    reg.miscela = 13.9;
    if(sbloccaValore("anticipo")) reg.anticipo = 26;
    if(sbloccaValore("fasatura")) reg.fasatura = 3;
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
function aggiornaLettureRegolazione(){
  const i = S.motoreCorrente;
  const def = defMotore(i);
  const calc = calcolaMotore(i);
  const reg = regolazioneDi(i);
  for(const chiave of ["miscela","anticipo","fasatura"]){
    const el = document.getElementById("valore_" + chiave);
    if(el) el.innerHTML = PARAM_REGOLAZIONE[chiave].mostra(reg[chiave]) + "<small> " + PARAM_REGOLAZIONE[chiave].unita + "</small>";
    const avviso = document.getElementById("avviso_" + chiave);
    if(avviso){
      if(chiave === "miscela"){
        avviso.textContent = reg.miscela < 12 ? "MISCELA RICCA" : reg.miscela > 17 ? "MISCELA MAGRA" : (calc.sottosistemi.miscela < 0.25 ? "SERVONO COMPONENTI" : "");
        avviso.style.color = reg.miscela >= 12 && reg.miscela <= 17 ? "var(--ambra)" : "var(--rosso)";
      } else if(chiave === "anticipo"){
        avviso.textContent = calc.battito ? "BATTITO IN TESTA!" : "";
        avviso.style.color = "var(--rosso)";
      }
    }
    disegnaCurvaRegolazione("curva_" + chiave, chiave);
  }
  const vp = $("#valPotenza"); if(vp) vp.textContent = formattaCv(calc.cv);
  const ve = $("#valEfficienza"); if(ve) ve.textContent = dec1(calc.eff) + "%";
  const bp = $("#barraPotenzaBanco"); if(bp) bp.style.width = clamp(calc.rapportoCv*100,0,100) + "%";
  const be = $("#barraEfficienzaBanco"); if(be) be.style.width = clamp(calc.rapportoEff*100,0,100) + "%";
  const cp = $("#cerchioPotenza"); if(cp){ cp.className = "cerchio-obiettivo" + (calc.rapportoCv>=1?" raggiunto":""); cp.textContent = calc.rapportoCv>=1 ? "✓" : ""; }
  const ce = $("#cerchioEfficienza"); if(ce){ ce.className = "cerchio-obiettivo" + (calc.rapportoEff>=1?" raggiunto":""); ce.textContent = calc.rapportoEff>=1 ? "✓" : ""; }
  const pill = $("#pillBattito");
  if(pill){ pill.classList.toggle("attivo", calc.battito); pill.innerHTML = "<i></i>BATTITO" + (calc.battito ? " IN TESTA!" : ""); }
  aggiornaIntestazione(calc);
}
export { renderizzaRegolazione };
