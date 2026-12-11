/* ============================================================
   COLLEZIONE (GARAGE) — Design originale V1
   ============================================================ */
import { calcolaMotore } from "./calcolo.js";
import { apriModale, chiudiModale, mostraToast } from "./comuni.js";
import { ETICHETTE_COLLO } from "./dati.js";
import { certificaMotore, costruisciProssimo } from "./schermo-motore.js";
import { PREFISSO, S, defMotore, testoCilindri } from "./stato.js";
import { $, clamp, dec1, escapeHtml, formattaCv, formattaIntero, numeroRomano } from "./util.js";

export function renderizzaCollezione() {
  const certificati = S.certificati.filter(Boolean).length;
  const stelleTot = S.stelle.reduce((s, v) => s + (v || 0), 0);

  let html = "<div class='pannello'><div class='pannello-titolo'>Scala dei motori — " + certificati + "/24 certificati</div>" +
    "<span class='pillola-bonus'>★ " + stelleTot + " stelle</span>" +
    "<span class='pillola-bonus'>Mk " + numeroRomano(S.prestigio + 1) + "</span>" +
    "<span class='pillola-bonus'>🏆 " + formattaIntero(S.trofei) + " trofei</span>" +
    "<div class='testo-debole'>Ogni motore va certificato superando entrambi gli obiettivi al limite di giri. Completata la scala, puoi ricostruirla come Mk II, Mk III... conservando carte, ricerche e lega.</div></div>";

  html += "<div class='linea-tempo'>";
  for (let i = 0; i < 24; i++) {
    const def = defMotore(i);
    const fatto = !!S.certificati[i];
    const corrente = i === S.motoreCorrente;
    const futuro = !fatto && !corrente;
    const st = S.stelle[i] || 0;
    const iconaMotore = def.disp === "radiale" ? "✳" : def.disp === "V" || def.disp === "W" ? "🔩" : "⚙";

    let interno = "";
    if (corrente) {
      const calc = calcolaMotore(i);
      const compCollo = calc.comps.find(c => c.id === calc.colloCompId);
      interno =
        "<div class='meta-motore'><span><span class='tag-ora'>ORA</span></span><span>" + def.cc.toLocaleString("it-IT") + " cc · " + " " + testoCilindri(def.cyl) + " · " + def.tempi + " tempi</span></div>" +
        "<div class='nome-motore-carta'>" + escapeHtml(def.nome) + "</div>" +
        "<div class='barra-collezione'><div class='riga'><span>POTENZA</span><b>" + formattaCv(calc.cv) + " / " + formattaCv(def.obCv) + " CV</b></div><div class='barra-sottile'><i style='width:" + clamp(calc.rapportoCv * 100, 0, 100) + "%'></i></div></div>" +
        "<div class='barra-collezione'><div class='riga'><span>EFFICIENZA</span><b class='verde-t'>" + dec1(calc.eff) + " / " + dec1(def.obEff) + "%</b></div><div class='barra-sottile verde'><i style='width:" + clamp(calc.rapportoEff * 100, 0, 100) + "%'></i></div></div>" +
        "<div class='suggerimento-collo'>" + (calc.battito ? "Battito in testa: riduci l'anticipo o migliora il raffreddamento." :
          calc.mancatePct > 8 ? "Mancate accensioni " + Math.round(calc.mancatePct) + "%: migliora " + (compCollo ? compCollo.nome.toLowerCase() : "le candele") + " per una scintilla più pulita." :
          escapeHtml(ETICHETTE_COLLO[calc.colloTipo] || "") + " Consigliato: " + (compCollo ? escapeHtml(compCollo.nome.toLowerCase()) : "")) + "</div>" +
        "<button class='btn-costruisci-prossimo " + (calc.certificabile || fatto ? "pronto" : "") + "' id='btnAzioneCollezione'" + ((calc.certificabile || fatto) ? "" : " disabled") + ">" +
        (fatto ? (i >= 23 ? "RICOSTRUISCI LA SCALA" : "COSTRUISCI IL PROSSIMO MOTORE") : "CERTIFICA IL MOTORE") +
        "<span class='sotto'>" + (fatto ? (i >= 23 ? "tutti i motori completati" : escapeHtml(defMotore(i + 1).nome) + " ti aspetta") : (calc.certificabile ? "entrambi gli obiettivi superati ✓" : "supera entrambi gli obiettivi al limite di giri")) + "</span></button>";
    } else if (fatto) {
      interno =
        "<div class='meta-motore'><span>#" + (i + 1) + " · " + def.cc.toLocaleString("it-IT") + " cc · " + testoCilindri(def.cyl) + "</span><span style='color:var(--ambra); letter-spacing:2px;'>" + "★".repeat(st) + "</span></div>" +
        "<div class='nome-motore-carta'>" + escapeHtml(def.nome) + "</div>" +
        "<div class='certificato-testo'>✓ Certificato · obiettivi " + formattaCv(def.obCv) + " CV e " + dec1(def.obEff) + "% superati</div>";
    } else {
      const eProssimo = i === S.motoreCorrente + 1;
      interno =
        "<div class='meta-motore'><span>" + (eProssimo ? "<span class='tag-prossimo-motore'>IL PROSSIMO</span>" : "") + "</span><span>#" + (i + 1) + "</span></div>" +
        "<div class='nome-motore-carta'>" + escapeHtml(def.nome) + "</div>" +
        "<div class='testo-debole'>" + escapeHtml(def.tratto) + "<br>Obiettivi: " + formattaCv(def.obCv) + " CV · " + dec1(def.obEff) + "%</div>";
    }
    html += "<div class='voce-collezione " + (fatto ? "certificato" : corrente ? "corrente" : "futuro") + "'>" +
      "<div class='nodo-collezione'>" + (fatto ? "✓" : "") + "</div>" +
      "<div class='carta-motore'><div class='miniatura-motore'>" + iconaMotore + "</div><div class='dettaglio-motore'>" + interno + "</div></div></div>";
  }
  html += "</div>";
  html += "<button class='btn-scuro' id='btnAzzera' style='width:100%; margin-top:8px;'>AZZERA IL SALVATAGGIO</button>" +
    "<div class='testo-debole' style='text-align:center; margin-top:6px;'>Utile per ricominciare la prova da capo.</div>";

  $("#pannelloCollezione").innerHTML = html;

  const btnAz = $("#btnAzioneCollezione");
  if (btnAz) btnAz.addEventListener("click", () => {
    if (S.certificati[S.motoreCorrente]) costruisciProssimo();
    else certificaMotore();
  });
  const bz = $("#btnAzzera");
  if (bz) bz.addEventListener("click", () => {
    apriModale("<h2>Azzera il salvataggio?</h2><div class='testo'>Tutti i progressi (motori, carte, ricerche, gettoni) verranno cancellati.</div>" +
      "<div class='riga-bottoni'><button class='btn-scuro' id='btnAnnullaAzzera'>ANNULLA</button><button class='btn-verde' id='btnConfermaAzzera'>AZZERA TUTTO</button></div>");
    $("#btnAnnullaAzzera").addEventListener("click", chiudiModale);
    $("#btnConfermaAzzera").addEventListener("click", () => {
      try { localStorage.removeItem(PREFISSO); } catch (e) { }
      location.reload();
    });
  });
}