/* ============================================================
   COLLEZIONE (GARAGE) — Scala 24 motori, stelle, ricostruzione
   ============================================================ */
import { calcolaMotore } from "./calcolo.js";
import { apriModale, chiudiModale, mostraToast } from "./comuni.js";
import { ETICHETTE_COLLO, MOTORI, DISPOSIZIONI } from "./dati.js";
import { certificaMotore, costruisciProssimo } from "./schermo-motore.js";
import { PREFISSO, S, defMotore, testoCilindri } from "./stato.js";
import { $, clamp, dec1, escapeHtml, formattaCv, formattaIntero, numeroRomano } from "./util.js";

export function renderizzaCollezione() {
  const certificati = S.certificati.filter(Boolean).length;
  const stelleTot = S.stelle.reduce((s,v)=>s+(v||0),0);

  let html = `<div class="pannello"><div class="pannello-titolo">Scala dei motori — ${certificati}/24 certificati</div>
    <span class="pill-bonus">⭐ ${stelleTot} stelle</span>
    <span class="pill-bonus">Mk ${numeroRomano(S.prestigio+1)}</span>
    <span class="pill-bonus">🏆 ${formattaIntero(S.trofei)} trofei</span>
  </div>`;

  MOTORI.forEach((m, i) => {
    const isCert = S.certificati[i];
    const stars = S.stelle[i] || 0;
    const isCurr = i === S.motoreCorrente;
    const calc = calcolaMotore(i);
    const def = defMotore(i);
    const icon = m.disp==="radiale"?"⛲":m.disp==="V"?"⛽":m.disp==="boxer"?"🔧":m.disp==="W"?"🔀":"⚙";

    html += `
      <div class="engine-list-item ${isCert?'certificato':''} ${isCurr?'corrente':''}">
        <div class="engine-mini">${icon}</div>
        <div class="engine-info">
          <div class="engine-list-name">${escapeHtml(m.nome)} ${S.prestigio>0?"Mk "+numeroRomano(S.prestigio+1):""}</div>
          <div class="engine-list-specs">${m.cc} cc • ${testoCilindri(m.cyl)} • ${escapeHtml(DISPOSIZIONI[m.disp])} • ${m.tempi}T</div>
          <div class="engine-list-badges">
            ${isCert?'<span class="badge certified">✓ Certificato</span>':''}
            ${stars>0?'<span class="badge stars">★'+stars+'</span>':''}
            ${i<S.motoreCorrente?'<span class="badge">Completato</span>':''}
          </div>
          ${!isCert && i<=S.motoreCorrente ? `
            <div class="progress-thin" style="margin-top:6px;"><div class="fill" style="width:${Math.min(100,calc.rapportoCv*100)}%"></div></div>
            <div style="font-size:9px;color:var(--text-dim);margin-top:2px;">HP ${formattaCv(calc.cv)}/${formattaCv(def.obCv)} • Eff ${calc.eff.toFixed(1)}%/${def.obEff}%</div>
          ` : ''}
        </div>
      </div>
    `;
  });

  if (S.motoreCorrente >= 23) {
    html += `<button class="btn-viola" id="btnRicostruisci" style="width:100%;margin-top:10px;">RICOSTRUZIONE (Mk ${numeroRomano(S.prestigio+2)})</button>`;
  } else if (S.motoreCorrente < 23) {
    html += `<button class="btn-build-next" id="btnCostruisciProssimo">COSTRUISCI PROSSIMO: ${escapeHtml(MOTORI[S.motoreCorrente+1].nome)}</button>`;
  }

  $("#pannelloCollezione").innerHTML = html;

  $("#btnCostruisciProssimo")?.addEventListener("click", costruisciProssimo);
  $("#btnRicostruisci")?.addEventListener("click", () => {
    if (confirm("Ricostruire la scala? Terrà carte, ricerche, leghe e trofei. Motori e componenti si azzerano.")) {
      ricostruzione();
    }
  });
}

function ricostruzione() {
  S.prestigio++;
  S.motoreCorrente = 0;
  S.parti = {}; S.regolazioni = {}; S.assetti = {};
  S.certificati = []; S.stelle = [];
  S.regaloGratuitoTs = 0; S.cassaExtra = {data:"", usate:0};
  salva();
  mostraToast("Ricostruzione completata! Mk " + numeroRomano(S.prestigio+1));
  aggiornaIntestazione();
  renderizzaCollezione();
  certificaMotore(); // re-render
}