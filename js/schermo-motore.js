/* ============================================================
   SCHERMO MOTORE — Simulazione, gauges, componenti, certificazione
   ============================================================ */
import { AudioMotore } from "./audio.js";
import { calcolaMotore, componenteBloccato, costoComponente } from "./calcolo.js";
import { aggiornaBarraObiettivi, aggiornaIntestazione, aggiungiEsperienzaPass, aggiungiObiettivo, apriModale, chiudiModale, mostraToast } from "./comuni.js";
import { DISPOSIZIONI, ETICHETTE_COLLO, GRUPPI, MOTORI, componentiPerMotore } from "./dati.js";
import { disegnaMotore } from "./disegno.js";
import { renderizzaCollezione } from "./schermo-collezione.js";
import { S, defMotore, livelliDi, regolazioneDi, salva, salvaTraUnPo, testoCilindri, assetto, coronaDi, ordineDi } from "./stato.js";
import { $, $$, clamp, dec1, escapeHtml, formattaCv, formattaIntero, numeroRomano, soldi } from "./util.js";

/* ------- State ------- */
let giriAttuali = 0;
let angoloAlbero = 0;
let premuto = false;
let temperaturaAttuale = 22;
let accumuloPopup = 0, timerPopup = 0;
let calcCorrente = null;
let gruppoSelezionato = 0;
let quantitaAcquisto = 1;
let ultimoAggiornamentoUI = 0;
let autoRevTimer = 0;

/* DOM Elements (new structure) */
const rpmNeedle = $("#rpmNeedle");
const rpmFg = $("#rpmFg");
const rpmTarget = $("#rpmTarget");
const powerNeedle = $("#powerNeedle");
const powerFg = $("#powerFg");
const powerTarget = $("#powerTarget");
const tempMarker = $("#tempMarker");
const afrMarker = $("#afrMarker");
const autoRing = $("#autoRing");
const payoutPopup = $("#popupGuadagno");

/* ------- Helpers ------- */
function setNeedle(el, deg) { if (el) el.style.transform = `translateX(-50%) rotate(${deg}deg)`; }
function setCircularProgress(el, pct) {
  if (!el) return;
  const dash = 180; // 3/4 circle
  el.style.strokeDashoffset = dash * (1 - clamp(pct, 0, 1));
}
function setMarker(el, pct) { if (el) el.style.left = `${clamp(pct, 0, 100)}%`; }
function setRing(el, pct) {
  if (!el) return;
  const dash = 85;
  el.style.strokeDashoffset = dash * (1 - clamp(pct, 0, 1));
}

/* ------- Simulazione tempo reale ------- */
export function aggiornaSim(dt) {
  const i = S.motoreCorrente;
  const def = defMotore(i);
  calcCorrente = calcolaMotore(i);

  const inAccelerazione = premuto || S.autoRev;
  const target = inAccelerazione ? def.giriMax : 450;
  const velocita = inAccelerazione ? 2.8 : 1.2;
  giriAttuali += (target - giriAttuali) * (1 - Math.exp(-dt * velocita));
  if (giriAttuali < 0) giriAttuali = 0;

  angoloAlbero += (giriAttuali/60) * Math.PI*2 * dt;

  const norm = clamp(giriAttuali/def.giriMax, 0, 1);

  /* Guadagno */
  const guadagno = calcCorrente.reddito/60 * dt * (0.30 + 1.95*norm*norm);
  S.soldi += guadagno;
  accumuloPopup += guadagno;
  timerPopup += dt;
  if (timerPopup >= 1) {
    timerPopup = 0;
    if (accumuloPopup >= 1 && norm > 0.2) {
      payoutPopup.textContent = "+" + soldi(accumuloPopup);
      payoutPopup.classList.remove("show"); void payoutPopup.offsetWidth; payoutPopup.classList.add("show");
    }
    accumuloPopup = 0;
  }

  /* Temperatura */
  const tempTarget = clamp(52 + 62*norm*norm*(1.28 - calcCorrente.sottosistemi.surriscaldamento*0.55) + (calcCorrente.battito ? 13 : 0), 20, 128);
  temperaturaAttuale += (tempTarget - temperaturaAttuale) * Math.min(1, dt*0.5);

  /* Obiettivi stats */
  if (norm > 0.55) S.statistiche.secondiAccelerata += dt;

  /* Audio */
  AudioMotore.aggiorna(norm, giriAttuali, def, inAccelerazione ? 1 : 0.2);

  /* Draw engine */
  const cvOra = calcCorrente.cv * (0.10 + 0.90*Math.pow(norm, 1.35));
  const corona = coronaDi(i);
  disegnaMotore(angoloAlbero, i, {mancate: calcCorrente.mancatePct, accensione: 0.25 + norm, corona});

  /* UI update throttled */
  ultimoAggiornamentoUI += dt;
  if (ultimoAggiornamentoUI > 0.1) {
    ultimoAggiornamentoUI = 0;
    aggiornaUI(def, calcCorrente, norm, cvOra);
  }
}

function aggiornaUI(def, calc, norm, cvOra) {
  /* Gauges */
  $("#uiGiri").textContent = formattaIntero(giriAttuali);
  $("#uiCoppia").innerHTML = formattaCv(Math.max(0, cvOra*7120/Math.max(300,giriAttuali))) + " <span class='unita'>Nm</span>";
  $("#uiTemperatura").textContent = Math.round(temperaturaAttuale);
  $("#uiPotenza").textContent = formattaCv(cvOra);
  $("#uiEfficienza").textContent = calc.eff.toFixed(1);
  $("#uiMiscela").textContent = regolazioneDi(S.motoreCorrente).miscela.toFixed(1);
  $("#uiMancate").textContent = Math.round(calc.mancatePct) + "%";

  /* RPM gauge - 3/4 circle, -120deg to +120deg */
  const rpmPct = norm;
  const rpmDeg = -120 + rpmPct * 240;
  setNeedle(rpmNeedle, rpmDeg);
  setCircularProgress(rpmFg, rpmPct);
  /* Red zone marker at 90% */
  if (rpmTarget) rpmTarget.style.display = rpmPct > 0.85 ? "block" : "none";

  /* Power gauge */
  const powerPct = clamp(cvOra / def.giriMax * 60, 0, 1); // rough
  const powerDeg = -120 + powerPct * 240;
  setNeedle(powerNeedle, powerDeg);
  setCircularProgress(powerFg, powerPct);
  if (powerTarget) powerTarget.style.display = powerPct > 0.8 ? "block" : "none";

  /* Temp marker */
  setMarker(tempMarker, clamp((temperaturaAttuale-40)/88, 0, 1) * 100);

  /* AFR marker */
  const afr = regolazioneDi(S.motoreCorrente).miscela;
  setMarker(afrMarker, clamp((afr-9)/11, 0, 1) * 100);

  /* Auto-rev ring */
  if (S.autoRev) setRing(autoRing, (Date.now()/2000)%1);
  else setRing(autoRing, 0);

  aggiornaIntestazione(calc);
  aggiornaCertificazione(def, calc);
  aggiornaSuggerimento(calc);
}

function aggiornaCertificazione(def, calc) {
  $("#uiPosizione").textContent = (S.motoreCorrente+1) + "/24";
  const st = S.stelle[S.motoreCorrente] || 0;
  $("#uiStelle").innerHTML = [1,2,3].map(k => `<span class="${k<=st?'filled':''}">★</span>`).join("");

  const hpPct = clamp(calc.rapportoCv, 0, 1.5);
  const effPct = clamp(calc.rapportoEff, 0, 1.5);

  $("#barraPotenza").style.width = (hpPct*100) + "%";
  $("#barraEfficienza").style.width = (effPct*100) + "%";
  $("#uiBarraPotenzaTesto").textContent = `${formattaCv(calc.cv)} / ${formattaCv(def.obCv)} CV`;
  $("#uiBarraEfficienzaTesto").textContent = `${calc.eff.toFixed(1)} / ${def.obEff.toFixed(1)}%`;

  const pronto = calc.certificabile && (S.stelle[S.motoreCorrente]||0) < 3;
  const btn = $("#btnCertifica");
  if (btn) {
    btn.disabled = !pronto;
    btn.textContent = pronto ? "CERTIFICA MOTORE" : "CERTIFICAZIONE NON PRONTA";
    btn.classList.toggle("ready", pronto);
  }
}

function aggiornaSuggerimento(calc) {
  const map = {
    soffocamento: "Soffocamento: migliora aspirazione/scarico per far respirare il motore.",
    surriscaldamento: "Surriscaldamento: potenzia raffreddamento/intercooler.",
    mancate: "Mancate accensioni: aggiorna candele/impianto accensione.",
    miscela: "Miscela: regola AFR (target 12.8–15.4) o potenzia alimentazione.",
    potenza: "Potenza limitata: pistoni/albero/basamento al limite.",
    collo: "Centralina: serve ECU TUNE per sbloccare la mappa.",
    battito: "Battito in testa: riduci anticipo o migliora raffreddamento."
  };
  $("#uiSuggerimento").textContent = map[calc.colloTipo] || "Motore bilanciato.";
}

/* ------- Render componenti ------- */
export function renderizzaComponenti() {
  const i = S.motoreCorrente;
  const def = defMotore(i);
  const calc = calcCorrente || calcolaMotore(i);
  const comps = componentiPerMotore(def.base);

  /* Upgrade tabs */
  const tabsHtml = GRUPPI.map((g, gi) => {
    const count = comps.filter(c => c.gruppo === gi).length;
    const bestInGroup = comps.some(c => c.gruppo === gi && c.id === calc.colloCompId);
    return `<button class="upgrade-tab ${gi===gruppoSelezionato?'active':''}" data-gruppo="${gi}">
      ${escapeHtml(g.nome)}<span class="count">${count}</span>${bestInGroup?'<span class="star">★</span>':''}
    </button>`;
  }).join("");
  $("#uiGruppiComponenti").innerHTML = tabsHtml;
  $$("#uiGruppiComponenti .upgrade-tab").forEach(b => b.addEventListener("click", () => {
    gruppoSelezionato = parseInt(b.dataset.gruppo, 10);
    renderizzaComponenti();
  }));

  /* Parts grid */
  const list = comps.filter(c => c.gruppo === gruppoSelezionato);
  $("#uiComponenti").innerHTML = list.map(c => {
    const lv = livelliDi(i, c.id);
    const maxed = lv >= c.max;
    const blocked = componenteBloccato(i, c);
    const isBest = (!blocked && !maxed && c.id === calc.colloCompId);
    const costo = costoComponente(i, c, lv);
    const deltaHp = (calc.cv - def.cvSerie) * (c.cv / comps.reduce((s,x)=>s+x.cv, 0));
    return `
      <div class="part-card ${isBest?'best':''} ${blocked||maxed?'locked':''}">
        ${isBest?'<span class="part-tag">★ MIGLIORE</span>':''}
        ${blocked?'<span class="part-tag locked">🔒 ' + escapeHtml(blocked.reqNome) + ' Lv ' + blocked.lvRichiesto + '</span>':''}
        ${maxed?'<span class="part-tag">MAX</span>':''}
        <div class="part-name">${escapeHtml(c.nome)}</div>
        <div class="part-tier">${escapeHtml(ETICHETTE_COLLO[c.tipo] || c.tipo)}</div>
        <div class="part-pips">
          ${Array.from({length:c.max}, (_,k)=>`<span class="part-pip ${k<lv?'filled':''} ${k===c.max-1 && lv===c.max?'maxed':''}"></span>`).join("")}
        </div>
        <div class="part-desc">${escapeHtml(c.desc)}</div>
        ${!maxed && !blocked ? `<div class="part-delta">+${deltaHp.toFixed(1)} CV</div>` : ''}
        ${!maxed && !blocked
          ? `<button class="buy-btn" data-compra="${c.id}" data-qty="${quantitaAcquisto}">${soldi(costo)}</button>`
          : maxed ? `<div class="buy-btn" style="background:#1a3a2a;color:#2ee89a;border:1px solid #1f7a55">MAX</div>`
          : `<div class="locked-text"><b>Bloccato:</b> ${escapeHtml(blocked.reqNome)} livello ${blocked.lvRichiesto} richiesto</div>`}
      </div>
    `;
  }).join("");

  /* Buy buttons */
  $$("#uiComponenti .buy-btn").forEach(b => b.addEventListener("click", e => {
    const id = b.dataset.compra;
    const qty = parseInt(b.dataset.qty, 10);
    compraComponente(i, id, qty);
  }));

  /* Quantity buttons */
  const q1 = $("#qta1"), q10 = $("#qta10");
  if (q1 && q10) {
    q1.classList.toggle("toccato", quantitaAcquisto===1);
    q10.classList.toggle("toccato", quantitaAcquisto===10);
  }
}

/* Quantity selector injected in UI */
function getQtyButtonsHtml() {
  return `<div style="display:flex;gap:8px;margin:8px 0;">
    <button id="qta1" class="btn-scuro tag-livello ${quantitaAcquisto===1?'toccato':''}" style="flex:1;padding:8px;">×1</button>
    <button id="qta10" class="btn-scuro tag-livello ${quantitaAcquisto===10?'toccato':''}" style="flex:1;padding:8px;">×10</button>
  </div>`;
}

/* Inject qty buttons before parts grid */
function injectQtyButtons() {
  const grid = $("#uiComponenti");
  if (grid && !$("#qta1")) {
    const wrapper = document.createElement("div");
    wrapper.innerHTML = getQtyButtonsHtml();
    grid.parentNode.insertBefore(wrapper.firstElementChild, grid);
    $("#qta1").addEventListener("click", () => { quantitaAcquisto=1; renderizzaComponenti(); });
    $("#qta10").addEventListener("click", () => { quantitaAcquisto=10; renderizzaComponenti(); });
  }
}

function compraComponente(motoreIdx, compId, qty) {
  const def = defMotore(motoreIdx);
  const comp = componentiPerMotore(def.base).find(c => c.id === compId);
  if (!comp) return;
  let totale = 0;
  for (let k=0;k<qty;k++) {
    const lv = livelliDi(motoreIdx, compId);
    if (lv >= comp.max) break;
    const costo = costoComponente(motoreIdx, comp, lv);
    if (S.soldi < costo) { if (k===0) mostraToast("Soldi insufficienti"); break; }
    S.soldi -= costo; totale += costo;
    if (!S.parti[motoreIdx]) S.parti[motoreIdx] = {};
    S.parti[motoreIdx][compId] = lv + 1;
    S.statistiche.miglioramenti++;
  }
  if (totale > 0) {
    mostraToast(`Acquistato ${comp.nome} ×${qty} per ${soldi(totale)}`);
    salva();
    renderizzaComponenti();
    aggiornaIntestazione();
    renderizzaCollezione();
  }
}

/* ------- Certificazione ------- */
export function certificaMotore() {
  const i = S.motoreCorrente;
  const calc = calcolaMotore(i);
  if (!calc.certificabile) { mostraToast("Obiettivi non raggiunti"); return; }
  if (!S.certificati[i]) S.certificati[i] = true;
  const stelle = S.stelle[i] || 0;
  if (stelle < 3) S.stelle[i] = stelle + 1;
  const bonus = [0, 0.15, 0.30][stelle+1] || 0;
  if (!S.assetti[i]) S.assetti[i] = assetto(i);
  S.assetti[i].certBonus = bonus;
  salva();
  mostraToast(`Motore certificato! ★${S.stelle[i]} — Bonus: +${Math.round(bonus*100)}%`);
  aggiornaIntestazione();
  renderizzaComponenti();
  renderizzaCollezione();
}

/* ------- Prossimo motore ------- */
export function costruisciProssimo() {
  if (S.motoreCorrente >= 23) { mostraToast("Hai completato la scala! Usa RICOSTRUZIONE."); return; }
  S.motoreCorrente++;
  S.parti[S.motoreCorrente] = {};
  S.regolazioni[S.motoreCorrente] = {miscela:14.7, anticipo:20, fasatura:0};
  S.assetti[S.motoreCorrente] = assetto(S.motoreCorrente);
  gruppoSelezionato = 0;
  giriAttuali = 0; angoloAlbero = 0; temperaturaAttuale = 22;
  salva();
  aggiornaIntestazione();
  renderizzaComponenti();
  renderizzaCollezione();
  if (S.motoreCorrente === 5) setTimeout(() => mostraToast("Dal 6° motore: Coppa Settimanale ed eventi giornalieri sbloccati al Banco!"), 600);
}

/* ------- Pedale accelerazione ------- */
export function collegaPedale() {
  const stage = $("#palco");
  const btn = $("#btnAccelerare");
  const press = (e) => { if (e && e.preventDefault) e.preventDefault(); premuto = true; AudioMotore.assicura(); btn.classList.add("pressed"); };
  const release = (e) => { premuto = false; btn.classList.remove("pressed"); };
  stage.addEventListener("pointerdown", press);
  btn.addEventListener("pointerdown", press);
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);
  stage.addEventListener("contextmenu", e => e.preventDefault());
  btn.addEventListener("contextmenu", e => e.preventDefault());
  btn.addEventListener("keydown", e => { if (e.code === "Space") { e.preventDefault(); press(e); } });
  btn.addEventListener("keyup", e => { if (e.code === "Space") { e.preventDefault(); release(e); } });
}

/* Called from main.js init */
export function initMotore() {
  injectQtyButtons();
  collegaPedale();
  $("#btnCertifica").addEventListener("click", certificaMotore);
  renderizzaComponenti();
}