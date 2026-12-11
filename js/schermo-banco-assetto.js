/* ============================================================
   BANCO ASSETTO — Design originale V1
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

  $("#pannelloAssetto").innerHTML =
    "<div class='pannello'><div class='pannello-titolo'>Configurazione del motore</div>" +
    "<div class='testo-debole'>" + escapeHtml(def.nome) + " · " + " " + testoCilindri(def.cyl) + " · " + escapeHtml(DISPOSIZIONI[def.disp]) + " · " + def.tempi + " tempi. La forma segue la disposizione originale del motore; qui scegli corona del pistone e ordine di accensione.</div></div>" +
    "<div class='sezione-titolo'>Corona del pistone (8 varianti)</div>" +
    "<div class='griglia-scelle'>" + CORONE.map(c =>
      "<button class='scelta " + (ass.corona === c.id ? "attiva" : "") + "' data-corona='" + c.id + "'><div class='nome-scelta'>" + escapeHtml(c.nome) + "</div><div class='desc-scelta'>" + escapeHtml(c.desc) + "</div></button>"
    ).join("") + "</div>" +
    "<div class='sezione-titolo'>Ordine di accensione</div>" +
    "<div class='griglia-scelle'>" + ordini.map(o =>
      "<button class='scelta " + (ass.ordine === o.id ? "attiva" : "") + "' data-ordine='" + o.id + "'><div class='nome-scelta'>" + escapeHtml(o.nome) + "</div><div class='desc-scelta'>" + escapeHtml(o.desc) + "</div></button>"
    ).join("") + "</div>" +
    "<div class='testo-debole' style='margin-top:10px;'>Il suono del motore segue l'ordine di accensione: cambialo e premi il pedale nella schermata Motore per sentire la differenza. Dal quinto cilindro in poi, nelle versioni complete, l'ordine si può anche scrivere a mano.</div>";

  $$("#pannelloAssetto [data-corona]").forEach(b => b.addEventListener("click", () => {
    S.assetti[i].corona = b.dataset.corona;
    salva(); renderizzaAssetto();
    mostraToast("Corona del pistone: " + (CORONE.find(c => c.id === b.dataset.corona) || {}).nome);
  }));
  $$("#pannelloAssetto [data-ordine]").forEach(b => b.addEventListener("click", () => {
    S.assetti[i].ordine = b.dataset.ordine;
    salva(); renderizzaAssetto();
    mostraToast("Ordine di accensione aggiornato: ascolta il nuovo suono!");
    AudioMotore.assicura();
  }));
}