/* Modulo stato.js — Motori Idle (replica in italiano) */
import { CARTE, CORONE, MOTORI, ORDINI, RICERCHE } from "./dati.js";
import { chiaveData, soldi } from "./util.js";

const PREFISSO = "motori-idle-it-v1";
const VERSIONE_ATTUALE = 1;
/* Migrazioni del salvataggio: MIGRAZIONI[n] porta i dati dalla versione n-1 alla n.
   Aggiungere una voce qui quando cambia la struttura dello stato, senza toccare il caricatore. */
const MIGRAZIONI = {
  // 2: (dati) => { dati.nuovoCampo = valoreDiDefault; }
};
/* ---------- Stato ---------- */
function statoIniziale(){
  return {
    v:VERSIONE_ATTUALE,
    soldi:60, gemme:60, trofei:0,
    chiavi:{grigia:2, viola:0, oro:0},
    motoreCorrente:0,
    certificati:[], stelle:[],
    parti:{}, regolazioni:{}, assetti:{},
    ricercaCompletata:[], banchi:[null,null,null], banchiSbloccati:1,
    carte:{}, contatoriCassa:{base:0, premiumEpica:0, premiumLeggendaria:0, suprema:0},
    lega:{indice:0, stadio:1},
    tentativi:{num:5, aggiornato:Date.now()},
    obiettivi:{data:chiaveData(), valori:{giri:0, componenti:0, gare:0, casse:0}, riscossi:{}},
    calendario:{dataUltimoRiscatto:"", giorno:0},
    pass:{esperienza:0, riscossi:[]},
    statistiche:{secondiAccelerata:0, miglioramenti:0, gareVinte:0, gareGiocate:0, casseAperte:0},
    regaloGratuitoTs:0, cassaExtra:{data:"", usate:0},
    prestigio:0,
    autoRev:false, suono:true,
    ultimaVolta:Date.now()
  };
}
/* Porta i dati salvati alla versione attuale applicando le migrazioni in sequenza. */
function migra(dati){
  let v = (dati && dati.v) || 1;
  while(v < VERSIONE_ATTUALE && MIGRAZIONI[v+1]){
    MIGRAZIONI[v+1](dati);
    v++;
  }
  dati.v = v;
  return dati;
}
/* Stato globale: caricato da localStorage (migrato se necessario) o inizializzato. */
export const S = (() => {
  const base = statoIniziale();
  try {
    const salvato = localStorage.getItem(PREFISSO);
    if(salvato){
      const datiSalvati = JSON.parse(salvato);
      if(datiSalvati && typeof datiSalvati === "object") return Object.assign(base, migra(datiSalvati));
    }
  } catch(e){ /* salvataggio non disponibile (o non valido): si prosegue in memoria */ }
  return base;
})();

let salvataggioTimer = null;
function salva(){
  S.ultimaVolta = Date.now();
  try { localStorage.setItem(PREFISSO, JSON.stringify(S)); } catch(e){}
}
function salvaTraUnPo(){
  if(salvataggioTimer) return;
  salvataggioTimer = setTimeout(() => { salvataggioTimer = null; salva(); }, 400);
}

/* ---------- Definizioni derivate ---------- */
function defMotore(i){
  const m = MOTORI[i];
  const p = S.prestigio;
  return {
    base:m, indice:i, nome:m.nome, cc:m.cc, cyl:m.cyl, disp:m.disp, tempi:m.tempi,
    cvSerie:m.cv,
    obCv:m.obCv * (1 + p*2),
    obEff:m.obEff,
    giriMax:m.giri,
    reddito:m.reddito * 3 * Math.pow(2.5, p),
    costo:m.costo * Math.pow(3, p),
    fatto:m.fatto, tratto:m.tratto
  };
}
function testoCilindri(n){
  return n + (n === 1 ? " cilindro" : " cilindri");
}
function livelliMotore(i){
  return S.parti[i] || {};
}
function livelliDi(i, id){
  const t = livelliMotore(i);
  return t[id] || 0;
}
function regolazioneDi(i){
  if(!S.regolazioni[i]) S.regolazioni[i] = {miscela:14.7, anticipo:20, fasatura:0};
  return S.regolazioni[i];
}
function assetto(i){
  if(!S.assetti) S.assetti = {};
  if(!S.assetti[i]) S.assetti[i] = {corona:"piatta", ordine:((ORDINI[MOTORI[i].disp]||ORDINI.mono)||[{id:"uno"}])[0].id};
  return S.assetti[i];
}
function coronaDi(i){
  const id = assetto(i).corona;
  return CORONE.find(c => c.id === id) || CORONE[0];
}
function ordineDi(i){
  const disp = MOTORI[i].disp;
  const lista = ORDINI[disp] || ORDINI.mono;
  return lista.find(o => o.id === assetto(i).ordine) || lista[0];
}

/* ---------- Effetti ricerca e carte ---------- */
function effettoRicerca(tipo){
  let tot = 0;
  for(const id of S.ricercaCompletata){
    const r = RICERCHE.find(x => x.id === id);
    if(r && r.effetto && r.effetto.tipo === tipo) tot += r.effetto.valore;
  }
  return tot;
}
function sbloccaValore(chiave){
  return S.ricercaCompletata.some(id => {
    const r = RICERCHE.find(x => x.id === id);
    return r && r.effetto && r.effetto.sblocca === chiave;
  });
}
function bonusCarte(tipoId){
  let tot = 0;
  for(const c of CARTE){
    if(c.effettoId !== tipoId) continue;
    const n = S.carte[c.id] || 0;
    if(n > 0) tot += c.valore * (1 + 0.3*(n-1));
  }
  return tot;
}
function pilotaHa(id){ return S.ricercaCompletata.includes(id); }
export { PREFISSO, salva, salvaTraUnPo, defMotore, testoCilindri, livelliMotore, livelliDi, regolazioneDi, assetto, coronaDi, ordineDi, effettoRicerca, sbloccaValore, bonusCarte, pilotaHa };
