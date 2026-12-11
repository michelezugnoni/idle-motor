/* ============================================================
   CASSE E CARTE — Chest opening, collection, shop
   ============================================================ */
import { calcolaMotore } from "./calcolo.js";
import { aggiornaBarraObiettivi, aggiornaIntestazione, aggiungiEsperienzaPass, aggiungiObiettivo, applicaRicompense, apriModale, chiudiModale, controllaGiorno, mostraToast } from "./comuni.js";
import { CARTE, CASSE, RARITA } from "./dati.js";
import { S, bonusCarte, defMotore, salva } from "./stato.js";
import { $, $$, clamp, dec1, durataBreve, escapeHtml, formattaIntero, scegli, soldi } from "./util.js";

let filtroCarta = "tutte";

function costoCassaValuta(cassa) {
  const calc = calcolaMotore(S.motoreCorrente);
  if (cassa.id === "base") return {tipo:"soldi", importo:Math.round(calc.reddito*16)};
  if (cassa.id === "premium") return {tipo:"gemme", importo:150};
  return {tipo:"gemme", importo:400};
}

function apriCassa(cassaId, usaChiave=true) {
  const cassa = CASSE.find(c=>c.id===cassaId); if (!cassa) return;
  const costo = costoCassaValuta(cassa);
  if (usaChiave) {
    if ((S.chiavi[cassa.chiave]||0) <= 0) { mostraToast("Nessuna chiave " + cassa.chiave); return; }
    S.chiavi[cassa.chiave]--;
  } else {
    if (costo.tipo==="soldi" && S.soldi < costo.importo) { mostraToast("Soldi insufficienti"); return; }
    if (costo.tipo==="gemme" && S.gemme < costo.importo) { mostraToast("Gemme insufficienti"); return; }
    S[costo.tipo] -= costo.importo;
  }

  const ct = S.contatoriCassa[cassaId] || 0;
  S.contatoriCassa[cassaId] = ct + 1;
  const garantita = cassa.garanzia && ct > 0 && ct % cassa.garanzia.dopo === 0;
  const garantita2 = cassa.garanziaDue && ct > 0 && ct % cassa.garanziaDue.dopo === 0;

  const carte = [];
  for (let k=0;k<cassa.cartePerApertura;k++) {
    let pool = CARTE.filter(c=>!garantita && !garantita2);
    if (garantita) pool = CARTE.filter(c=>c.rarita===cassa.garanzia.rarita);
    else if (garantita2) pool = CARTE.filter(c=>c.rarita===cassa.garanziaDue.rarita);
    else {
      const r = Math.random()*100;
      let acc=0, rarita="comune";
      for (const [raro,prob] of Object.entries(cassa.probabilita)) { acc+=prob; if(r<=acc){rarita=raro;break;} }
      pool = CARTE.filter(c=>c.rarita===rarita);
    }
    const carta = scegli(pool);
    carte.push(carta);
    S.carte[carta.id] = (S.carte[carta.id]||0) + 1;
    if (carta.bonus) applicaRicompense({carte:{[carta.id]:1}});
  }
  S.statistiche.casseAperte++; aggiungiObiettivo("casse"); salva();

  /* Modal result */
  let html = `<div class='modal-header'><div class='modal-title'>🧰 Cassa ${cassa.nome.toUpperCase()} aperta</div><button class='modal-close'>✕</button></div><div class='modal-body'>`;
  carte.forEach(c => {
    const r = RARITA.find(x=>x.id===c.rarita);
    const desc = c.desc || c.effettoNome || "Bonus passivo per il tuo motore";
    html += `<div class='pannello' style='border-color:${r.colore};margin:8px 0;text-align:center;'>
      <div style='font-size:28px;'>${c.icona || "🃏"}</div>
      <div style='color:${r.colore};font-weight:900;font-size:13px;text-transform:uppercase;'>${c.nome}</div>
      <div style='font-size:10px;color:var(--text-dim);margin:4px 0;'>${escapeHtml(desc)}</div>
      <div style='color:${r.colore};font-weight:900;font-size:11px;'>${r.nome.toUpperCase()}</div>
    </div>`;
  });
  html += `<div style='margin-top:10px;font-size:11px;color:var(--amber);'>Le carte danno bonus permanenti (cumulabili con rendimento decrescente).</div>`;
  html += `<button class='btn-verde' id='btnChiudiModale' style='width:100%;margin-top:10px;'>CHIUDI</button></div>`;
  apriModale(html);
  $("#btnChiudiModale")?.addEventListener("click", chiudiModale);
  renderizzaCasse();
  renderizzaCarte();
  aggiornaIntestazione();
}

export function renderizzaCasse() {
  controllaGiorno();
  $("#pannelloCasse").innerHTML = CASSE.map(c => {
    const costo = costoCassaValuta(c);
    const keys = S.chiavi[c.chiave] || 0;
    const ct = S.contatoriCassa[c.id] || 0;
    const proxG = c.garanzia ? c.garanzia.dopo - (ct % c.garanzia.dopo) : 0;
    return `
      <div class="chest-card">
        <div class="chest-icon">${c.icon}</div>
        <div class="chest-title">${c.nome}</div>
        <div class="chest-sub">${c.sottotitolo}</div>
        <div class="chest-guarantee">${c.garanzia ? `${RARITA.find(r=>r.id===c.garanzia.rarita).nome} garantita tra ${proxG} aperture` : ''}</div>
        <div class="chest-cost">
          ${keys>0 ? `<span class="chip-key ${c.chiave==='viola'?'violet':c.chiave==='oro'?'gold':''}">${keys} χ ${c.chiave}</span>` : ''}
          <button class="btn-verde" data-apri-chiave="${c.id}" ${keys<=0 && costo.tipo==="gemme"?"disabled":""} style="flex:1;">
            ${keys>0 ? "APRI CON CHIAVE" : (costo.tipo==="soldi" ? soldi(costo.importo) : costo.importo + " ◆")}
          </button>
        </div>
        <div style="margin-top:6px;font-size:9px;color:var(--text-dim)">${escapeHtml(c.descrizione)}</div>
      </div>
    `;
  }).join("");

  $$("#pannelloCasse [data-apri-chiave]").forEach(b => b.addEventListener("click", () => apriCassa(b.dataset.apriChiave)));
}

export function renderizzaCarte() {
  const list = CARTE.filter(c => filtroCarta==="tutte" || c.rarita===filtroCarta);
  const filtHtml = `<button class="filter-btn ${filtroCarta==='tutte'?'active':''}" data-filtro="tutte" style="background:var(--bg-panel);border-color:var(--border);color:var(--text-dim);">TUTTE</button>` +
    RARITA.map(r => `<button class="filter-btn ${filtroCarta===r.id?'active':''}" data-filtro="${r.id}" style="border-color:${r.colore};color:${r.colore};">${r.nome.toUpperCase()}</button>`).join("");

  $("#pannelloCarte").innerHTML = `
    <div style="margin-bottom:10px;">${filtHtml}</div>
    <div class="cards-grid">${list.map(c => {
      const owned = S.carte[c.id] || 0;
      const r = RARITA.find(x=>x.id===c.rarita);
      return `
        <div class="collection-card ${owned>0?'owned':''}" style="border-color:${r.colore};">
          <div class="collection-icon">${c.icon}</div>
          <div class="collection-name">${escapeHtml(c.nome)}</div>
          <div class="collection-desc">${escapeHtml(c.desc)}</div>
          <div class="collection-count" style="color:${r.colore};">${owned>0?owned+"×":"Non posseduta"}</div>
        </div>
      `;
    }).join("")}</div>
  `;

  $$("#pannelloCarte [data-filtro]").forEach(b => b.addEventListener("click", () => {
    filtroCarta = b.dataset.filtro; renderizzaCarte();
  }));
}

export function simulaVideo(tipo) {
  const premi = {
    chiave:{chiavi:{grigia:1}}, tentativo:{chiavi:{grigia:1}},
    gemme:{gemme:25}, soldi:{soldi:Math.round(calcolaMotore(S.motoreCorrente).reddito*20)},
    cassa:{chiavi:{viola:1}}
  };
  const r = premi[tipo] || premi.soldi;
  applicaRicompense(r);
  mostraToast("Video: " + (tipo==="chiave"?"+1 Chiave Grigia":tipo==="tentativo"?"+1 Tentativo":tipo==="gemme"?"+25 ◆":tipo==="cassa"?"+1 Chiave Viola":"Soldi"));
}

export function apriNegozio() {
  const calc = calcolaMotore(S.motoreCorrente);
  const packs = [
    {id:"pack_soldi", nome:"Pacchetto Soldi", desc:"Soldi immediati", costo:{gemme:100}, premio:{soldi:Math.round(calc.reddito*100)}},
    {id:"pack_gemme", nome:"Pacchetto Gemme", desc:"Gemme per casse premium", costo:{gemme:500}, premio:{gemme:600}},
    {id:"pack_chiavi", nome:"Pacchetto Chiavi", desc:"3 chiavi grigie + 1 viola", costo:{gemme:300}, premio:{chiavi:{grigia:3, viola:1}}},
    {id:"pack_carte", nome:"Pacchetto Carte", desc:"5 carte casuali", costo:{gemme:400}, premio:{carte:{}}},
  ];
  let html = "<div class='modal-header'><div class='modal-title'>NEGOZIO</div><button class='modal-close'>✕</button></div><div class='modal-body'>";
  packs.forEach(p => {
    html += `<div class='pannello' style='margin:8px 0;display:flex;justify-content:space-between;align-items:center'>
      <div><b>${escapeHtml(p.nome)}</b><br><span style='font-size:11px;color:var(--text-dim)'>${escapeHtml(p.desc)}</span></div>
      <button class='btn-viola' data-shop='${p.id}' ${p.costo.gemme>S.gemme?"disabled":""}>${p.costo.gemme} ◆</button>
    </div>`;
  });
  html += "</div>";
  apriModale(html);
  $$("#radiceModale [data-shop]").forEach(b => b.addEventListener("click", () => {
    const p = packs.find(x=>x.id===b.dataset.shop);
    if (S.gemme < p.costo.gemme) { mostraToast("Gemme insufficienti"); return; }
    S.gemme -= p.costo.gemme;
    Object.entries(p.premio).forEach(([k,v])=>applicaRicompense({[k]:v}));
    chiudiModale(); apriNegozio(); aggiornaIntestazione();
  }));
}