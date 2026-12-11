/* ============================================================
   CASSE E CARTE — Design originale V1
   ============================================================ */
import { calcolaMotore } from "./calcolo.js";
import { aggiornaBarraObiettivi, aggiornaIntestazione, aggiungiEsperienzaPass, aggiungiObiettivo, applicaRicompense, apriModale, chiudiModale, controllaGiorno, mostraToast } from "./comuni.js";
import { CARTE, CASSE, RARITA } from "./dati.js";
import { S, bonusCarte, defMotore, salva } from "./stato.js";
import { $, $$, clamp, dec1, durataBreve, escapeHtml, formattaIntero, scegli, soldi } from "./util.js";

let filtroCarta = "tutte";

function costoCassaValuta(cassa) {
  const def = defMotore(S.motoreCorrente);
  const calc = calcolaMotore(S.motoreCorrente);
  if (cassa.id === "base") return { tipo: "soldi", importo: Math.round(calc.reddito * 16) };
  if (cassa.id === "premium") return { tipo: "gemme", importo: 150 };
  return { tipo: "gemme", importo: 400 };
}

function regaloPronto() {
  return Date.now() - (S.regaloGratuitoTs || 0) >= 4 * 3600 * 1000;
}

function cassaGratuitaPronta() {
  return Date.now() - (S.cassaGratuitaTs || 0) >= 10 * 60 * 1000;
}

export function renderizzaCasse() {
  const def = defMotore(S.motoreCorrente);
  const calc = calcolaMotore(S.motoreCorrente);
  const restoRegalo = regaloPronto() ? 0 : (4 * 3600 * 1000 - (Date.now() - (S.regaloGratuitoTs || 0))) / 1000;
  const restoGratuita = cassaGratuitaPronta() ? 0 : ((S.cassaGratuitaTs || 0) - Date.now()) / 1000;
  const extraRimaste = Math.max(0, 3 - (S.cassaExtra.usate || 0));

  let html = "";
  html += "<div class='riga-valute'>" +
    "<div class='valuta-gemme'><span style='font-size:17px;'>◆</span> " + formattaIntero(S.gemme) + " <button class='btn-plus' id='btnNegozioGemme'>+</button></div>" +
    "<div class='chiavi'>" +
    "  <span class='chip-key'>🔑 " + S.chiavi.grigia + "</span>" +
    "  <span class='chip-key viola-t'>🔑 " + S.chiavi.viola + "</span>" +
    "  <span class='chip-key oro-t'>🔑 " + S.chiavi.oro + "</span>" +
    "</div></div>";

  html += "<div class='griglia-regali'>";
  html += "<div class='carta-regalo'><div class='icona-grande'>🎁</div><div class='titolo'>REGALO GIORNALIERO</div>" +
    "<div class='sotto'>◆ +16 · 🔑 +1</div>" +
    "<button class='btn-verde' id='btnRegalo' " + (regaloPronto() ? "" : "disabled") + ">" + (regaloPronto() ? "RISCUOTI" : "TRA " + durataBreve(restoRegalo).toUpperCase()) + "</button></div>";
  html += "<div class='carta-regalo'><div class='icona-grande'>🧰</div><div class='titolo'>CASSA GRATUITA</div>" +
    "<div class='sotto'>BASE · " + (cassaGratuitaPronta() ? "1 pronta" : "tra " + durataBreve(restoGratuita)) + "</div>" +
    "<button class='btn-scuro' id='btnCassaGratuita' " + (cassaGratuitaPronta() ? "" : "disabled") + " style='color:var(--green); border-color:#1f7a55;'>APRI</button></div>";
  html += "<div class='carta-regalo'><div class='icona-grande'>🧰</div><div class='titolo'>CASSA EXTRA</div>" +
    "<div class='sotto'>BASE · " + extraRimaste + " rimaste oggi</div>" +
    "<button class='btn-scuro' id='btnCassaExtra' " + (extraRimaste > 0 ? "" : "disabled") + ">▶ GUARDA</button></div>";
  html += "</div>";

  html += "<div class='griglia-casse'>";
  for (const cassa of CASSE) {
    const chiaveNome = cassa.chiave;
    const nChiavi = S.chiavi[chiaveNome];
    const costoV = costoCassaValuta(cassa);
    const puoChiave = nChiavi >= cassa.costoChiave;
    const puoValuta = costoV.tipo === "soldi" ? S.soldi >= costoV.importo : S.gemme >= costoV.importo;

    const barre = RARITA.map(r => {
      const p = cassa.probabilita[r.id] || 0;
      return "<i style='width:" + p + "%; background:" + r.colore + ";'></i>";
    }).join("");

    let contatore = 0, soglia = 10;
    if (cassa.id === "base") { contatore = S.contatoriCassa.base; soglia = 10; }
    if (cassa.id === "premium") { contatore = S.contatoriCassa.premiumLeggendaria; soglia = 20; }
    if (cassa.id === "suprema") { contatore = S.contatoriCassa.suprema; soglia = 25; }

    const pips = Array.from({ length: 10 }, (_, k) => {
      const pieni = Math.floor(clamp(contatore / soglia, 0, 1) * 10);
      const gar = cassa.garanzia;
      const col = gar ? (RARITA.find(r => r.id === gar.rarita) || {}).colore : "#a9c6d8";
      return "<i class='" + (k < pieni ? "pieno" : "") + "' style='--rarita:" + col + "'></i>";
    }).join("");

    let extraGaranzia = "";
    if (cassa.id === "premium") {
      extraGaranzia = "<div class='riga-garanzia'><span style='color:#c07cff;'>EPICA</span><span style='color:#a9c6d8;'>ogni 10</span></div>" +
        "<div class='pista-pity'>" + Array.from({ length: 10 }, (_, k) => "<i class='" + (k < S.contatoriCassa.premiumEpica % 10 ? "pieno" : "") + "' style='--rarita:#c07cff'></i>").join("") + "</div>";
    }

    const classe = cassa.id === "premium" ? "viola" : cassa.id === "suprema" ? "oro" : "";
    const stileLarghezza = cassa.id === "suprema" ? " style='grid-column:1/-1'" : "";
    const nomeColor = cassa.id === "base" ? "#eaf6ff" : cassa.id === "premium" ? "#c07cff" : "#ffb84d";

    html += "<div class='carta-cassa " + classe + "'" + stileLarghezza + ">" +
      "<div style='display:flex; justify-content:space-between; align-items:flex-start;'><div><div class='nome' style='color:" + nomeColor + "'>" + cassa.nome + "</div><div class='sott-nome'>" + escapeHtml(cassa.sottotitolo) + "</div></div>" +
      "<button class='btn-scuro' style='padding:4px 10px; border-radius:50%;' data-info-cassa='" + cassa.id + "'>i</button></div>" +
      "<div class='icona-cassa'>" + cassa.icona + "</div>" +
      "<div class='barra-probabilita'>" + barre + "</div>" +
      "<div class='riga-garanzia'><span style='color:" + (RARITA.find(r => r.id === cassa.garanzia.rarita) || {}).colore + "'>" + cassa.garanzia.etichetta + " GARANTITA</span><span style='color:#a9c6d8;'>ogni " + cassa.garanzia.dopo + "</span></div>" +
      "<div class='pista-pity'>" + pips + "</div>" + extraGaranzia +
      "<div class='riga-costo'><span>CHIAVE ×" + cassa.costoChiave + " (" + chiaveNome + ")</span><button class='btn-verde' style='padding:7px 13px;' data-apri-chiave='" + cassa.id + "' " + (puoChiave ? "" : "disabled") + ">APRI · 🔑" + nChiavi + "</button></div>" +
      "<div class='riga-costo'><span>" + (costoV.tipo === "soldi" ? "OPPURE SOLDI" : "OPPURE GEMME") + "</span><button class='btn-scuro' style='padding:7px 13px;' data-apri-valuta='" + cassa.id + "' " + (puoValuta ? "" : "disabled") + ">" + (costoV.tipo === "soldi" ? soldi(costoV.importo) : "◆ " + costoV.importo) + "</button></div>" +
      "</div>";
  }
  html += "</div>";
  html += "<div class='testo-debole' style='margin-top:10px;'>Le casse sono a estrazione casuale: le probabilità complete sono su ogni cassa (tasto i). Le copie duplicate delle carte aumentano i bonus con rendimento decrescente.</div>";

  $("#pannelloCasse").innerHTML = html;

  const bn = $("#btnNegozioGemme"); if (bn) bn.addEventListener("click", apriNegozio);
  const br = $("#btnRegalo"); if (br) br.addEventListener("click", () => {
    if (!regaloPronto()) return;
    S.regaloGratuitoTs = Date.now();
    applicaRicompense({ gemme: 16, chiavi: { grigia: 1 } });
    salva(); mostraToast("Regalo giornaliero: ◆ +16 · 🔑 +1");
    renderizzaCasse(); aggiornaIntestazione(); aggiornaBarraObiettivi();
  });
  const bcg = $("#btnCassaGratuita"); if (bcg) bcg.addEventListener("click", () => {
    if (!cassaGratuitaPronta()) return;
    S.cassaGratuitaTs = Date.now() + 10 * 60 * 1000;
    apriCassa("base", "gratuita");
  });
  const bce = $("#btnCassaExtra"); if (bce) bce.addEventListener("click", () => {
    controllaGiorno();
    if ((S.cassaExtra.usate || 0) >= 3) { mostraToast("Casse extra esaurite oggi: tornano domani."); return; }
    simulaVideo(() => {
      controllaGiorno();
      S.cassaExtra.usate = (S.cassaExtra.usate || 0) + 1;
      apriCassa("base", "extra");
    });
  });
  $$("#pannelloCasse [data-apri-chiave]").forEach(b => b.addEventListener("click", () => apriCassa(b.dataset.apriChiave, "chiave")));
  $$("#pannelloCasse [data-apri-valuta]").forEach(b => b.addEventListener("click", () => apriCassa(b.dataset.apriValuta, "valuta")));
  $$("#pannelloCasse [data-info-cassa]").forEach(b => b.addEventListener("click", () => {
    const cassa = CASSE.find(c => c.id === b.dataset.infoCassa);
    const righe = RARITA.map(r => "<div class='riga-classifica'><span style='color:" + r.colore + "'>" + r.nome + "</span><span>" + dec1(cassa.probabilita[r.id] || 0) + "%</span></div>").join("");
    apriModale("<h2>" + cassa.icona + " Cassa " + cassa.nome + "</h2><div class='testo'>" + escapeHtml(cassa.descrizione) + "</div>" +
      "<div class='sezione-titolo'>Probabilità per carta</div>" + righe +
      "<div class='testo' style='margin-top:8px;'>Ogni apertura estrae " + cassa.cartePerApertura + " carte diverse o duplicate.</div>" +
      "<button class='btn-verde' id='btnChiudiModale' style='width:100%;'>HO CAPITO</button>");
  }));
}

function tiraRarita(prob) {
  const voci = RARITA.map(r => ({ id: r.id, p: prob[r.id] || 0 }));
  const tot = voci.reduce((s, v) => s + v.p, 0);
  let x = Math.random() * tot;
  for (const v of voci) { if ((x -= v.p) <= 0) return v.id; }
  return "comune";
}

export function apriCassa(idCassa, metodo) {
  const cassa = CASSE.find(c => c.id === idCassa);
  const costoV = costoCassaValuta(cassa);
  if (metodo === "chiave") {
    if (S.chiavi[cassa.chiave] < cassa.costoChiave) { mostraToast("Ti mancano le chiavi per questa cassa."); return; }
    S.chiavi[cassa.chiave] -= cassa.costoChiave;
  } else if (metodo === "valuta") {
    if (costoV.tipo === "soldi") {
      if (S.soldi < costoV.importo) { mostraToast("Fondi insufficienti."); return; }
      S.soldi -= costoV.importo;
    } else {
      if (S.gemme < costoV.importo) { mostraToast("Gettoni insufficienti."); return; }
      S.gemme -= costoV.importo;
    }
  }

  const cnt = S.contatoriCassa;
  let raritaForzataMin = null;
  if (idCassa === "base") {
    cnt.base++;
    if (cnt.base >= 10) raritaForzataMin = "epica";
  }
  if (idCassa === "premium") {
    cnt.premiumEpica++; cnt.premiumLeggendaria++;
    if (cnt.premiumLeggendaria >= 20) raritaForzataMin = "leggendaria";
    else if (cnt.premiumEpica >= 10) raritaForzataMin = "epica";
  }
  if (idCassa === "suprema") {
    cnt.suprema++;
    if (cnt.suprema >= 25) raritaForzataMin = "mitica";
  }
  const indiceRarita = (rid) => RARITA.findIndex(r => r.id === rid);
  const trovate = [];
  for (let k = 0; k < cassa.cartePerApertura; k++) {
    let rarita;
    if (raritaForzataMin && k === cassa.cartePerApertura - 1) {
      const minIdx = indiceRarita(raritaForzataMin);
      const probRidotta = {};
      let tot = 0;
      for (const r of RARITA) { if (indiceRarita(r.id) >= minIdx) { probRidotta[r.id] = cassa.probabilita[r.id] || 0; tot += probRidotta[r.id]; } }
      let x = Math.random() * tot;
      rarita = raritaForzataMin;
      for (const r of RARITA) { if (probRidotta[r.id]) { x -= probRidotta[r.id]; if (x <= 0) { rarita = r.id; break; } } }
    } else {
      rarita = tiraRarita(cassa.probabilita);
    }
    const pool = CARTE.filter(c => c.rarita === rarita);
    const cartaEstratta = scegli(pool);
    S.carte[cartaEstratta.id] = (S.carte[cartaEstratta.id] || 0) + 1;
    trovate.push({ carta: cartaEstratta, rarita: RARITA.find(r => r.id === rarita) });
  }
  const ha = (rid) => trovate.some(t => indiceRarita(t.rarita.id) >= indiceRarita(rid));
  if (idCassa === "base" && ha("epica")) cnt.base = 0;
  if (idCassa === "premium") {
    if (ha("epica")) cnt.premiumEpica = 0;
    if (ha("leggendaria")) { cnt.premiumLeggendaria = 0; cnt.premiumEpica = 0; }
    if (raritaForzataMin === "leggendaria") cnt.premiumLeggendaria = 0;
  }
  if (idCassa === "suprema" && ha("mitica")) cnt.suprema = 0;
  S.statistiche.casseAperte++;
  aggiungiObiettivo("casse", 1);
  aggiungiEsperienzaPass(5);
  salva();

  const carteHtml = trovate.map(t =>
    "<div class='risultato-carta' style='--rarita:" + t.rarita.colore + "'><div class='icona-carta'>" + t.carta.icona + "</div>" +
    "<div class='nome'>" + escapeHtml(t.carta.nome) + "</div>" +
    "<div style='color:" + t.rarita.colore + "; font-weight:900; font-size:11px;'>" + t.rarita.nome.toUpperCase() + "</div>" +
    "<div class='effetto'>+" + dec1(t.carta.valore * 100) + "% " + t.carta.effettoNome.toLowerCase() + "</div></div>"
  ).join("");
  apriModale("<h2>🧰 Cassa " + cassa.nome + " aperta</h2><div class='risultato-carte'>" + carteHtml + "</div>" +
    "<div class='testo'>Le carte aggiungono bonus permanenti: potenza attuale +" + dec1(bonusCarte("potenza") * 100) + "%, efficienza +" + dec1(bonusCarte("efficienza") * 100) + "%, reddito +" + dec1(bonusCarte("reddito") * 100) + "%.</div>" +
    "<button class='btn-verde' id='btnChiudiModale' style='width:100%;'>RITIRA LE CARTE</button>");
  renderizzaCasse(); aggiornaIntestazione();
}

export function renderizzaCarte() {
  const filtri = "<button class='filtro-rarita " + (filtroCarta === "tutte" ? "attivo" : "") + "' data-filtro='tutte' style='--rarita:#a9c6d8'>Tutte (56)</button>" +
    RARITA.map(r => "<button class='filtro-rarita " + (filtroCarta === r.id ? "attivo" : "") + "' data-filtro='" + r.id + "' style='--rarita:" + r.colore + "'>" + r.nome + "</button>").join("");
  const lista = CARTE.filter(c => filtroCarta === "tutte" || c.rarita === filtroCarta);
  const possedute = Object.keys(S.carte).filter(k => S.carte[k] > 0).length;
  $("#pannelloCarte").innerHTML =
    "<div class='pannello'><div class='pannello-titolo'>La tua collezione — " + possedute + "/56 carte</div>" +
    "<span class='pillola-bonus'>⚡ Potenza +" + dec1(bonusCarte("potenza") * 100) + "%</span>" +
    "<span class='pillola-bonus'>🍃 Efficienza +" + dec1(bonusCarte("efficienza") * 100) + "%</span>" +
    "<span class='pillola-bonus'>€ Reddito +" + dec1(bonusCarte("reddito") * 100) + "%</span>" +
    "<div class='testo-debole' style='margin-top:4px;'>Ogni copia oltre la prima vale il 30% in più del bonus base. Apri le casse per completare la raccolta.</div></div>" +
    "<div class='filtri-rarita'>" + filtri + "</div>" +
    "<div class='griglia-carte'>" + CARTE.filter(c => filtroCarta === "tutte" || c.rarita === filtroCarta).map(c => {
      const n = S.carte[c.id] || 0;
      const r = RARITA.find(x => x.id === c.rarita);
      return "<div class='carta-carta " + (n ? "" : "non-posseduta") + "' style='--rarita:" + r.colore + "'>" +
        "<div class='icona-carta'>" + c.icona + "</div>" +
        "<div class='nome-carta'>" + escapeHtml(c.nome) + "</div>" +
        "<div class='desc-carta'>+" + dec1(c.valore * 100) + "% " + c.effettoNome.toLowerCase() + "<br>" + r.nome + "</div>" +
        "<div class='possesso'>" + (n ? "×" + n : "NON POSSEDUTA") + "</div></div>";
    }).join("") + "</div>";
  $$("#pannelloCarte [data-filtro]").forEach(b => b.addEventListener("click", () => { filtroCarta = b.dataset.filtro; renderizzaCarte(); }));
}

export function simulaVideo(dopo) {
  apriModale("<h2>▶ Video ricompensa</h2><div class='testo'>Simulazione del video pubblicitario (nessuna pubblicità reale in questa replica): la ricompensa arriva tra pochi secondi...</div>" +
    "<div class='barra-sottile verde' style='height:14px;'><i id='barraVideo' style='width:0%'></i></div>" +
    "<div class='testo' style='text-align:center; margin-top:8px;' id='testoVideo'>Preparazione...</div>");
  let p = 0;
  const intervallo = setInterval(() => {
    p += 4;
    const barra = $("#barraVideo"), testo = $("#testoVideo");
    if (!barra) { clearInterval(intervallo); return; }
    barra.style.width = Math.min(100, p) + "%";
    testo.textContent = "Ricompensa in arrivo tra " + Math.max(0, Math.ceil((100 - p) / 33)) + " s";
    if (p >= 100) {
      clearInterval(intervallo);
      chiudiModale();
      dopo();
    }
  }, 120);
}

export function apriNegozio() {
  apriModale("<h2>◆ Gettoni e chiavi</h2>" +
    "<div class='testo'>In questa replica non ci sono pagamenti reali: i pacchetti qui sotto sono <b>simulazioni</b> per provare banchi e casse. (Nella versione originale i gettoni si comprano con denaro vero.)</div>" +
    "<div class='riga-obiettivo'><div class='icona-obiettivo'>◆</div><div class='testi'><div class='nome-obiettivo'>500 gettoni — simulazione</div><div class='premi'>Per banchi di ricerca e casse speciali</div></div><button class='btn-riscatta' id='btnSimulaGemme'>OTTIENI</button></div>" +
    "<div class='riga-obiettivo'><div class='icona-obiettivo'>🔑</div><div class='testi'><div class='nome-obiettivo'>Chiavi (1 viola + 1 oro) — simulazione</div><div class='premi'>Per Premium e Suprema</div></div><button class='btn-riscatta' id='btnSimulaChiavi'>OTTIENI</button></div>" +
    "<button class='btn-scuro' id='btnChiudiModale' style='width:100%;'>CHIUDI</button>");
  const bg = $("#btnSimulaGemme"); if (bg) bg.addEventListener("click", () => { S.gemme += 500; salva(); mostraToast("Simulazione: +500 gettoni ◆"); aggiornaIntestazione(); renderizzaCasse(); });
  const bc = $("#btnSimulaChiavi"); if (bc) bc.addEventListener("click", () => { S.chiavi.viola++; S.chiavi.oro++; salva(); mostraToast("Simulazione: +1 chiave viola, +1 oro 🔑"); aggiornaIntestazione(); renderizzaCasse(); });
}