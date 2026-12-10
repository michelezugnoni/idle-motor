/* Modulo calcolo.js — Motori Idle (replica in italiano) */
import { MOTORI, componentiPerMotore } from "./dati.js";
import { S, bonusCarte, coronaDi, defMotore, effettoRicerca, livelliDi, ordineDi, pilotaHa, regolazioneDi, sbloccaValore } from "./stato.js";
import { clamp, gauss } from "./util.js";

/* ---------- Calcoli del motore ---------- */
function fattoriRegolazione(i){
  const reg = regolazioneDi(i);
  let fMiscelaP = 0.55 + 0.62*gauss(reg.miscela, 12.8, 2.3);
  let fMiscelaE = 0.62 + 0.55*gauss(reg.miscela, 15.4, 2.9);
  let fAnticipoP = 0.94, fAnticipoE = 0.96;
  if(sbloccaValore("anticipo")){
    fAnticipoP = 0.72 + 0.50*gauss(reg.anticipo, 27, 9.5);
    fAnticipoE = 0.82 + 0.32*gauss(reg.anticipo, 23, 10);
  }
  let fFasaturaP = 0.95, fFasaturaE = 0.97;
  if(sbloccaValore("fasatura")){
    fFasaturaP = 0.80 + 0.38*gauss(reg.fasatura, 5, 7);
    fFasaturaE = 0.85 + 0.28*gauss(reg.fasatura, -2, 8);
  }
  if(pilotaHa("mappa-adattiva")){
    fMiscelaP = Math.max(fMiscelaP, 0.98); fAnticipoP = Math.max(fAnticipoP, 0.98); fFasaturaP = Math.max(fFasaturaP, 0.98);
    fMiscelaE = Math.max(fMiscelaE, 0.98); fAnticipoE = Math.max(fAnticipoE, 0.98); fFasaturaE = Math.max(fFasaturaE, 0.98);
  }
  return {
    potenza: fMiscelaP * fAnticipoP * fFasaturaP / 0.94,
    efficienza: fMiscelaE * fAnticipoE * fFasaturaE / 0.96,
    miscelaP:fMiscelaP, miscelaE:fMiscelaE
  };
}
function costoComponente(i, comp, livelloAttuale){
  const def = defMotore(i);
  const costoRicerca = 1; /* i costi componenti non usano lo sconto ricerca */
  return def.costo * comp.costo * Math.pow(1.18, livelloAttuale) * costoRicerca;
}
function calcolaMotore(i){
  const def = defMotore(i);
  const comps = componentiPerMotore(def.base);
  let bonusCv = 0, sommaEff = 0;
  for(const c of comps){
    const lv = livelliDi(i, c.id);
    bonusCv += lv * c.cv;
    sommaEff += lv * c.eff;
  }
  const reg = fattoriRegolazione(i);
  const corona = coronaDi(i), ordine = ordineDi(i);
  const labP = effettoRicerca("potenza"), labE = effettoRicerca("efficienza");
  const carteP = bonusCarte("potenza"), carteE = bonusCarte("efficienza"), carteR = bonusCarte("reddito");
  let cv = def.cvSerie * (1 + bonusCv) * reg.potenza * (1 + corona.cv + ordine.cv) * (1 + labP) * (1 + carteP);
  let eff = def.obEff*0.72 + sommaEff*1.5 + (reg.efficienza - 1)*22
          + def.obEff*(corona.eff + ordine.eff)*0.6
          + def.obEff*(labE + carteE*0.6)*0.55;
  eff = clamp(eff, 5, 45);
  const rapportoCv = cv / def.obCv;
  const rapportoEff = eff / def.obEff;
  const bonusLega = 1 + S.lega.indice*0.05 + (S.lega.stadio-1)*0.01;
  const reddito = def.reddito * (0.30 + 0.75*clamp(rapportoCv,0,1.6)) * (1 + carteR) * bonusLega;
  /* sintomi: rapporti sottosistemi 0..1 */
  const rap = (id) => { const c = comps.find(x=>x.id===id); return c ? livelliDi(i,id)/c.max : 0; };
  const sottosistemi = {
    soffocamento: (rap("aspirazione") + rap("scarico") + rap("valvole"))/3,
    surriscaldamento: (rap("raffreddamento") + rap("intercooler"))/2,
    mancate: rap("candele"),
    miscela: rap("alimentazione"),
    potenza: (rap("pistoni") + rap("albero") + rap("basamento"))/3,
    collo: rap("centralina")
  };
  const regVal = regolazioneDi(i);
  const sogliaBattito = pilotaHa("acqua-metanolo") ? 38 : 33;
  const battito = sbloccaValore("anticipo") && regVal.anticipo > sogliaBattito && sottosistemi.surriscaldamento < 0.55 && !pilotaHa("anticipo-intel");
  const mancateBase = 13*(1 - sottosistemi.mancate);
  const miscelaEstrema = (regVal.miscela < 11.5 || regVal.miscela > 18) ? 7 : (regVal.miscela < 12.5 || regVal.miscela > 17 ? 3 : 0);
  let mancatePct = clamp(mancateBase + miscelaEstrema - (pilotaHa("iridio") ? 4 : 0), 0, 45);
  /* collo di bottiglia: priorità ai sintomi, poi al sottosistema più indietro */
  let colloTipo = "potenza", colloCompId = "pistoni";
  if(battito){ colloTipo = "battito"; colloCompId = "raffreddamento"; }
  else if(mancatePct > 8){ colloTipo = "mancate"; colloCompId = "candele"; }
  else {
    let minTipo = null, minVal = 2;
    for(const k of Object.keys(sottosistemi)){
      if(k === "collo" && !comps.find(c=>c.id==="centralina")) continue;
      if(sottosistemi[k] < minVal){ minVal = sottosistemi[k]; minTipo = k; }
    }
    colloTipo = minTipo || "potenza";
    const mappa = {soffocamento:"aspirazione", surriscaldamento:"raffreddamento", mancate:"candele", miscela:"alimentazione", potenza:"pistoni", collo:"centralina"};
    colloCompId = mappa[colloTipo] || "pistoni";
    /* se il consigliato è bloccato o al massimo, risali al requisito / successivo */
    const consigliato = comps.find(c => c.id === colloCompId);
    if(consigliato && consigliato.requisito && livelliDi(i, consigliato.requisito.id) < consigliato.requisito.lv){
      colloCompId = consigliato.requisito.id;
    }
    if(livelliDi(i, colloCompId) >= (comps.find(c=>c.id===colloCompId)||{}).max){
      const alt = comps.find(c => c.cura === colloTipo && livelliDi(i,c.id) < c.max && (!c.requisito || livelliDi(i,c.requisito.id) >= c.requisito.lv));
      if(alt) colloCompId = alt.id;
    }
  }
  return {
    def, comps, cv, eff, rapportoCv, rapportoEff, reddito,
    fattori: reg, sottosistemi,
    battito, mancatePct,
    colloTipo, colloCompId,
    certificabile: rapportoCv >= 1 && rapportoEff >= 1,
    punteggioBanco: Math.max(1, Math.round(cv * (0.45 + 0.55*clamp(rapportoEff,0,1.4))))
  };
}
function componenteBloccato(i, comp){
  if(!comp.requisito) return null;
  const lv = livelliDi(i, comp.requisito.id);
  if(lv >= comp.requisito.lv) return null;
  const req = componentiPerMotore(MOTORI[i]).find(c => c.id === comp.requisito.id);
  return {reqNome: req ? req.nome : comp.requisito.id, lvRichiesto: comp.requisito.lv};
}
export { fattoriRegolazione, costoComponente, calcolaMotore, componenteBloccato };
