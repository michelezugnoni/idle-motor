/* ============================================================
   RICERCA (LAB) — 26 progetti, 6 rami, 3 banchi con timer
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
  return Math.max(5, Math.round(calc.reddito * r.costo * 4 * (1 - sconto)));
}
function tempoRicerca(r) {
  const base = r.tempo * 60;
  const velocita = 1 + effettoRicerca("tempoRicerca");
  return Math.round(base / velocita);
}

const reqArr = p => Array.isArray(p.req) ? p.req : (p.req ? [p.req] : []);

export function renderizzaRicerca() {
  const ramo = RAMI.find(r=>r.id===ramoSelezionato);
  const progetti = RICERCHE.filter(x=>x.ramo===ramoSelezionato);
  const calc = calcolaMotore(S.motoreCorrente);

  let html = `<div style="display:flex;gap:6px;margin-bottom:10px;overflow-x:auto;padding-bottom:4px;">`;
  RAMI.forEach(r => {
    const pronto = RICERCHE.some(p=>p.ramo===r.id && !S.ricercaCompletata.includes(p.id) && reqArr(p).every(rq=>S.ricercaCompletata.includes(rq)));
    html += `<button class="ramo ${ramoSelezionato===r.id?'attivo':''} ${pronto?'ha-pronto':''}" data-ramo="${r.id}">${escapeHtml(r.nome)}</button>`;
  });
  html += `</div>`;

  html += `<div class="pannello" style="margin-bottom:10px;">
    <div class="pannello-titolo">${escapeHtml(ramo.nome)} — Budget: ${soldi(calc.reddito*60)}</div>
    <div class="testo-debole">${progetti.filter(p=>S.ricercaCompletata.includes(p.id)).length}/${progetti.length} completati</div>
  </div>`;

  progetti.forEach(p => {
    const done = S.ricercaCompletata.includes(p.id);
    const reqOk = !p.req || reqArr(p).every(r=>S.ricercaCompletata.includes(r));
    const inProgresso = S.banchi.some(b=>b && b.progetto===p.id);
    const bancoIdx = S.banchi.findIndex(b=>b && b.progetto===p.id);
    const costo = costoRicerca(p);
    const tempo = tempoRicerca(p);

    let btnHtml = "";
    if (done) {
      btnHtml = "<span style='color:var(--green);font-weight:900;'>COMPLETATO ✓</span>";
    } else if (inProgresso) {
      const b = S.banchi[bancoIdx];
      const rimanente = Math.max(0, b.fine - Date.now());
      btnHtml = `<div style='font-family:var(--font-tech);font-weight:900;color:var(--cyan);'>${durataBreve(rimanente)}</div>`;
    } else if (!reqOk) {
      btnHtml = "<button class='btn-scuro' disabled style='width:100%;'>BLOCCATO</button>";
    } else if (S.soldi < costo) {
      btnHtml = `<button class='btn-scuro' disabled style='width:100%;'>${soldi(costo)} (mancano ${soldi(costo-S.soldi)})</button>`;
    } else {
      btnHtml = `<button class='btn-verde' data-avvia-ricerca='${p.id}' style='width:100%;'>AVVIA (${soldi(costo)} • ${durataBreve(tempo*1000)})</button>`;
    }

    html += `
      <div class="progetto ${done?'completato':''} ${!done && reqOk?'pronto':''}" data-id="${p.id}">
        <div class="pannello-titolo" style="display:flex;justify-content:space-between;align-items:center;">
          <span>${escapeHtml(p.nome)}</span>
          <span class="tag${!done && reqOk?' tag-prossimo':''}">${escapeHtml(p.effetto.sblocca?'SBLOCCA '+p.effetto.sblocca:p.effetto.tipo.toUpperCase())}</span>
        </div>
        <div class="testo-debole" style="margin:4px 0;">${escapeHtml(p.desc)}</div>
        <div class="tag" style="margin-top:4px;">Costo ricerca: ${soldi(costo)}</div>
        <div class="tag" style="margin-top:2px;">Tempo: ${durataBreve(tempo*1000)}</div>
        ${p.req?`<div class="tag tag-prossimo" style="margin-top:4px;">Richiede: ${reqArr(p).map(r=>RICERCHE.find(x=>x.id===r)?.nome).join(", ")}</div>`:''}
        <div style="margin-top:8px;">${btnHtml}</div>
        ${p.effetto.tipo==="costoRicerca"||p.effetto.tipo==="tempoRicerca"?`<div class="tag" style="margin-top:4px;background:#0b3325;border-color:var(--green);color:var(--green)">Bonus: ${p.effetto.valore*100}% ${p.effetto.tipo==="costoRicerca"?"sconto costo":"velocità ricerca"}</div>`:''}
      </div>
    `;
  });

  html += `<div class="pannello" style="margin-top:10px;">
    <div class="pannello-titolo">BANCHI RICERCA</div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px;">
      ${S.banchi.map((b, idx) => {
        if (!b) return `<div class="lab-bench" data-banco="${idx}"><div class="pill-bonus">+</div><div style="font-size:11px;color:var(--text-dim)">SBLOCCA (Liv. ${idx+2})</div></div>`;
        const p = RICERCHE.find(x=>x.id===b.progetto);
        const rem = Math.max(0, b.fine - Date.now());
        return `<div class="lab-bench active" data-banco="${idx}>
          <div style="font-weight:900;font-size:11px;">${escapeHtml(p?.nome||'')}</div>
          <div class="timer">${durataBreve(rem)}</div>
          <div style="font-size:9px;color:var(--text-dim)">Banco ${idx+1}</div>
        </div>`;
      }).join("")}
    </div>
  </div>`;

  $("#pannelloRicerca").innerHTML = html;

  $$("#pannelloRicerca [data-ramo]").forEach(btn => btn.addEventListener("click", () => {
    ramoSelezionato = btn.dataset.ramo; renderizzaRicerca();
  }));
  $$("#pannelloRicerca [data-avvia-ricerca]").forEach(btn => btn.addEventListener("click", () => {
    const p = RICERCHE.find(x=>x.id===btn.dataset.avviaRicerca);
    if (!p) return;
    const costo = costoRicerca(p);
    if (S.soldi < costo) { mostraToast("Soldi insufficienti"); return; }
    S.soldi -= costo;
    const bancoIdx = S.banchi.findIndex(b=>!b);
    if (bancoIdx === -1) { mostraToast("Nessun banco libero"); S.soldi += costo; return; }
    const tempo = tempoRicerca(p);
    S.banchi[bancoIdx] = {progetto:p.id, fine:Date.now()+tempo*1000};
    salva(); renderizzaRicerca(); aggiornaIntestazione();
    mostraToast("Ricerca avviata: " + escapeHtml(p.nome));
  }));
}

export function controllaRicerche() {
  aggiornaTimerBanchi();
}

export function aggiornaTimerBanchi() {
  let changed = false;
  S.banchi.forEach((b, idx) => {
    if (b && Date.now() >= b.fine) {
      const p = RICERCHE.find(x=>x.id===b.progetto);
      if (p) {
        S.ricercaCompletata.push(b.progetto);
        if (p.effetto.sblocca) { /* unlock handled by sbloccaValore */ }
        mostraToast("Ricerca completata: " + escapeHtml(p.nome));
      }
      S.banchi[idx] = null; changed = true;
    }
  });
  if (changed) { salva(); aggiornaIntestazione(); }
  /* Update visible timers */
  $$("#pannelloRicerca .timer").forEach((el, i) => {
    const b = S.banchi[i];
    if (b) el.textContent = durataBreve(Math.max(0, b.fine - Date.now()));
  });
}

