/* ============================================================
   BANCO ASSETTO — Corona pistone + Ordine accensione
   ============================================================ */
import { AudioMotore } from "./audio.js";
import { mostraToast } from "./comuni.js";
import { CORONE, DISPOSIZIONI, ORDINI } from "./dati.js";
import { S, assetto, defMotore, salva, testoCilindri } from "./stato.js";
import { $, $$, escapeHtml, scegli } from "./util.js";

export function renderizzaAssetto() {
  const i = S.motoreCorrente;
  const def = defMotore(i);
  const ass = assetto(i);
  const ordini = ORDINI[def.disp] || ORDINI.mono;

  const coroneHtml = CORONE.map(c => `
    <button class="setup-choice ${ass.corona===c.id?"selected":""}" data-corona="${c.id}">
      <div style="width:48px;height:48px;margin:0 auto 6px;background:#0a1c2c;border:1px solid var(--border);border-radius:8px;display:grid;place-items:center;font-size:22px;">${c.icon}</div>
      <div class="setup-name">${escapeHtml(c.nome)}</div>
      <div class="setup-bonus">${c.cv>0?"+"+c.cv*100+"% CV":""}${c.eff>0?" +"+c.eff*100+"% Eff":""}</div>
    </button>
  `).join("");

  const ordiniHtml = ordini.map(o => `
    <button class="setup-choice ${ass.ordine===o.id?"selected":""}" data-ordine="${o.id}">
      <div style="width:48px;height:48px;margin:0 auto 6px;background:#0a1c2c;border:1px solid var(--border);border-radius:8px;display:grid;place-items:center;font-size:10px;font-weight:900;">${o.id.toUpperCase()}</div>
      <div class="setup-name">${escapeHtml(o.nome)}</div>
      <div class="setup-bonus">${o.cv>0?"+"+o.cv*100+"% CV":""}${o.eff>0?" +"+o.eff*100+"% Eff":""}</div>
    </button>
  `).join("");

  $("#pannelloAssetto").innerHTML = `
    <div class="pannello" style="margin-bottom:10px;">
      <div class="pannello-titolo">CONFIGURAZIONE MOTORE</div>
      <div class="testo-debole">${escapeHtml(def.nome)} — ${testoCilindri(def.cyl)} — ${escapeHtml(DISPOSIZIONI[def.disp])} — ${def.tempi} tempi</div>
    </div>
    <div class="pannello" style="margin-bottom:10px;">
      <div class="pannello-titolo">CORONA PISTONE</div>
      <div class="setup-grid">${coroneHtml}</div>
    </div>
    <div class="pannello">
      <div class="pannello-titolo">ORDINE ACCENSIONE</div>
      <div class="setup-grid">${ordiniHtml}</div>
    </div>
  `;

  $$("#pannelloAssetto [data-corona]").forEach(b => b.addEventListener("click", () => {
    S.assetti[i].corona = b.dataset.corona; salva(); renderizzaAssetto(); mostraToast("Corona: " + CORONE.find(c=>c.id===b.dataset.corona).nome);
  }));
  $$("#pannelloAssetto [data-ordine]").forEach(b => b.addEventListener("click", () => {
    S.assetti[i].ordine = b.dataset.ordine; salva(); renderizzaAssetto(); mostraToast("Ordine: " + (ORDINI[def.disp]||ORDINI.mono).find(o=>o.id===b.dataset.ordine).nome);
  }));
}