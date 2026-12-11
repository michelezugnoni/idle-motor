/* Motori Idle — Officina & Banco Prova (replica in italiano, solo lingua italiana)
   Motore di gioco: simulazione, rendering canvas, audio sintetizzato, interfaccia. */
(function(){
"use strict";

/* ---------- Utilità ---------- */
const $ = (s, r) => (r||document).querySelector(s);
const $$ = (s, r) => Array.from((r||document).querySelectorAll(s));
const clamp = (v,a,b) => Math.max(a, Math.min(b, v));
const lerp = (a,b,t) => a + (b-a)*t;
const gauss = (x, mu, sigma) => Math.exp(-((x-mu)*(x-mu))/(2*sigma*sigma));
const PREFISSO = "motori-idle-it-v1";

function formattaIntero(n){
  return Math.floor(n).toLocaleString("it-IT");
}
/* Formattazione grandi numeri: 1.234 | 12,4K | 3,20M | 1,90AA ... */
function suffissoGrande(soglia){
  const unita = ["", "K", "M", "B", "T"];
  if(soglia < unita.length) return unita[soglia];
  /* AA, AB ... AZ, BA ... ZZ (i valori raggiungibili non superano ZZ) */
  const idx = soglia - unita.length;
  const cifre = [Math.floor(idx/26) % 26, idx % 26];
  return cifre.map(k => String.fromCharCode(65+k)).join("");
}
function formattaGrande(n){
  if(!isFinite(n)) return "∞";
  if(n < 0) return "-" + formattaGrande(-n);
  let soglia = 0;
  let v = n;
  while(v >= 1000 && soglia < 900){ v /= 1000; soglia++; }
  if(soglia === 0) return formattaIntero(v);
  let testo;
  if(v >= 100) testo = v.toFixed(0);
  else if(v >= 10) testo = v.toFixed(1);
  else testo = v.toFixed(2);
  if(parseFloat(testo) >= 1000){ v /= 1000; soglia++; testo = "1,00"; return testo + suffissoGrande(soglia); }
  return testo.replace(".", ",") + suffissoGrande(soglia);
}
function soldi(n){ return "€ " + formattaGrande(n); }
function dec1(n){ return n.toFixed(1).replace(".", ","); }
function dec2(n){ return n.toFixed(2).replace(".", ","); }
function durataBreve(sec){
  sec = Math.max(0, Math.round(sec));
  if(sec < 60) return sec + " s";
  if(sec < 3600) return Math.floor(sec/60) + " min " + (sec%60) + " s";
  const h = Math.floor(sec/3600), m = Math.floor((sec%3600)/60);
  if(h < 24) return h + " h " + m + " min";
  return Math.floor(h/24) + " g " + (h%24) + " h";
}
function chiaveData(d){ d = d || new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
function randomTra(a,b){ return a + Math.random()*(b-a); }
function scegli(arr){ return arr[Math.floor(Math.random()*arr.length)]; }

/* ---------- Stato ---------- */
function statoIniziale(){
  return {
    v:1,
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
let S = statoIniziale();
try {
  const salvato = localStorage.getItem(PREFISSO);
  if(salvatato){
    const dati = JSON.parse(salvatato);
    if(dati && dati.v === 1) S = Object.assign(statoIniziale(), dati);
  }
} catch(e){ /* salvataggio non disponibile: si prosegue in memoria */ }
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

/* ---------- Audio sintetizzato ---------- */
const AudioMotore = {
  ctx:null, osc1:null, osc2:null, filtro:null, guadagno:null, rumoreGain:null,
  assicura(){
    if(this.ctx) { if(this.ctx.state === "suspended") this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if(!AC) return;
    this.ctx = new AC();
    const ctx = this.ctx;
    this.guadagno = ctx.createGain(); this.guadagno.gain.value = 0;
    this.filtro = ctx.createBiquadFilter(); this.filtro.type = "lowpass"; this.filtro.frequency.value = 420; this.filtro.Q.value = 2.2;
    const dist = ctx.createWaveShaper();
    const curva = new Float32Array(256);
    for(let k=0;k<256;k++){ const x = k/128 - 1; curva[k] = Math.tanh(2.2*x); }
    dist.curve = curva;
    this.osc1 = ctx.createOscillator(); this.osc1.type = "sawtooth";
    this.osc2 = ctx.createOscillator(); this.osc2.type = "square";
    const g2 = ctx.createGain(); g2.gain.value = 0.45;
    this.osc1.connect(this.filtro); this.osc2.connect(g2); g2.connect(this.filtro);
    this.filtro.connect(dist); dist.connect(this.guadagno); this.guadagno.connect(ctx.destination);
    /* rumore di scarico */
    const buffer = ctx.createBuffer(1, ctx.sampleRate*1.5, ctx.sampleRate);
    const dati = buffer.getChannelData(0);
    for(let k=0;k<dati.length;k++) dati[k] = Math.random()*2 - 1;
    const sorgente = ctx.createBufferSource(); sorgente.buffer = buffer; sorgente.loop = true;
    const passaBanda = ctx.createBiquadFilter(); passaBanda.type = "bandpass"; passaBanda.frequency.value = 700; passaBanda.Q.value = 0.7;
    this.rumoreGain = ctx.createGain(); this.rumoreGain.gain.value = 0.0;
    sorgente.connect(passaBanda); passaBanda.connect(this.rumoreGain); this.rumoreGain.connect(ctx.destination);
    this.osc1.start(); this.osc2.start(); sorgente.start();
  },
  aggiorna(rpmNorm, giri, defInfo, throttle){
    if(!this.ctx) return;
    const t = this.ctx.currentTime;
    const attivo = S.suono && (giri > 60);
    const hzScoppio = defInfo.cyl * (defInfo.tempi === 2 ? 1 : 0.5) * giri / 60;
    const f1 = clamp(hzScoppio, 18, 320);
    const f2 = clamp(hzScoppio/2, 12, 180);
    this.osc1.frequency.setTargetAtTime(f1, t, 0.04);
    this.osc2.frequency.setTargetAtTime(f2, t, 0.04);
    this.filtro.frequency.setTargetAtTime(320 + 1300*rpmNorm + 500*throttle, t, 0.06);
    this.guadagno.gain.setTargetAtTime(attivo ? 0.05 + 0.10*rpmNorm : 0, t, 0.08);
    if(this.rumoreGain) this.rumoreGain.gain.setTargetAtTime(attivo ? 0.012 + 0.05*rpmNorm*throttle : 0, t, 0.08);
  },
  scena(){
    if(!this.ctx) return;
    const t = this.ctx.currentTime;
    this.guadagno.gain.setTargetAtTime(0, t, 0.05);
    if(this.rumoreGain) this.rumoreGain.gain.setTargetAtTime(0, t, 0.05);
  }
};

/* ---------- Disegno del motore (canvas) ---------- */
const tela = $("#telaioMotore");
const ctxT = tela.getContext("2d");
function fasePerCilindro(i, n, disp, ordineId){
  const passo = (Math.PI*2) / Math.max(1,n);
  let idx = i;
  if(ordineId === "incrociato" && disp === "inline"){
    const meta = Math.ceil(n/2);
    idx = (i % 2 === 0) ? (i/2) : (meta + Math.floor(i/2));
  }
  if(disp === "radiale"){
    /* ordine dei radiali: salta un cilindro a ogni scoppio */
    let k = i;
    while(k % 2 === 0 && n % 2 === 1){ k = (k + n - 1) % n; break; }
    idx = (i * (n % 2 === 1 ? 2 : 2)) % n;
  }
  if(disp === "parallelo" && ordineId === "sfasato") idx = i * 0.5;
  return idx * passo;
}
function disegnaCilindro(cx, cy, asse, fase, angolo, opt){
  const u = {x:Math.cos(asse), y:Math.sin(asse)};
  const v = {x:-u.y, y:u.x};
  const corsa = opt.corsa || 52;
  const base = opt.base || 120;
  const distPistone = base + opt.lunghezza*0.42 + corsa*Math.cos(angolo + fase);
  const pin = {x:cx + u.x*distPistone, y:cy + u.y*distPistone};
  const perno = {x:cx + Math.cos(angolo+fase)*(opt.raggioManovella||34), y:cy + Math.sin(angolo+fase)*(opt.raggioManovella||34)};
  const inizioCanna = base + opt.lunghezza*0.10;
  const fineCanna = base + opt.lunghezza*0.98;
  const w = opt.larghezza||74;
  ctxT.save();
  ctxT.translate(cx, cy); ctxT.rotate(asse);
  /* canna */
  ctxT.fillStyle = opt.evidenziato ? "#6b3a16" : "#1b3a52";
  ctxT.strokeStyle = opt.evidenziato ? "#ff9a3d" : "#4a7ca0";
  ctxT.lineWidth = 3;
  ctxT.beginPath();
  ctxT.rect(inizioCanna, -w/2, fineCanna-inizioCanna, w);
  ctxT.fill(); ctxT.stroke();
  /* alette */
  ctxT.strokeStyle = opt.evidenziato ? "rgba(255,160,60,.55)" : "rgba(110,165,205,.5)";
  ctxT.lineWidth = 2.5;
  const passoAlette = opt.passoAlette || 17;
  for(let x = inizioCanna+8; x < fineCanna-6; x += passoAlette){
    ctxT.beginPath(); ctxT.moveTo(x, -w/2 - 3); ctxT.lineTo(x, w/2 + 3); ctxT.stroke();
  }
  if(opt.attivo){
    const lam = Math.pow(Math.max(0, Math.cos(angolo+fase)), 10) * (opt.accensione||0);
    if(lam > 0.04){
      const grad = ctxT.createRadialGradient(fineCanna-14, 0, 2, fineCanna-14, 0, 52);
      grad.addColorStop(0, "rgba(255,190,90,"+(0.85*lam)+")");
      grad.addColorStop(1, "rgba(255,120,40,0)");
      ctxT.fillStyle = grad;
      ctxT.beginPath(); ctxT.arc(fineCanna-14, 0, 52, 0, Math.PI*2); ctxT.fill();
    }
  }
  /* pistone */
  const px = distPistone;
  ctxT.fillStyle = "#e6eef6";
  ctxT.strokeStyle = "#7d97ab"; ctxT.lineWidth = 2.5;
  ctxT.beginPath(); ctxT.rect(px-20, -w/2+5, 40, w-10); ctxT.fill(); ctxT.stroke();
  ctxT.fillStyle = "#b9c9d8";
  ctxT.fillRect(px-20, -w/2+5, 40, 9);
  ctxT.fillStyle = "#20394f";
  ctxT.beginPath(); ctxT.arc(px, 0, 6, 0, Math.PI*2); ctxT.fill();
  /* testa */
  ctxT.fillStyle = "#274b66"; ctxT.strokeStyle = "#5b8db4";
  ctxT.beginPath(); ctxT.rect(fineCanna-4, -w/2-7, 20, w+14); ctxT.fill(); ctxT.stroke();
  /* valvole */
  const scalaV = opt.scalaValvole || 1;
  const aperte = Math.max(0, Math.sin(angolo + fase + 0.9)) * 10 * scalaV;
  const colori = ["#38bdf8", "#2ee89a"];
  for(let s = -1; s <= 1; s += 2){
    const vx = fineCanna + 22 + aperte*0.4;
    const vy = s*(w*0.26);
    ctxT.strokeStyle = colori[s<0?0:1]; ctxT.lineWidth = 3.5;
    ctxT.beginPath(); ctxT.moveTo(fineCanna+12, vy*0.7); ctxT.lineTo(vx, vy - s*aperte*0.3); ctxT.stroke();
    ctxT.fillStyle = colori[s<0?0:1];
    ctxT.beginPath();
    ctxT.ellipse(vx+3, vy - s*aperte*0.3, 10*scalaV, 6.5*scalaV, s*0.7, 0, Math.PI*2);
    ctxT.fill();
  }
  ctxT.restore();
  /* biella */
  ctxT.strokeStyle = "#b8c7d4"; ctxT.lineWidth = 13; ctxT.lineCap = "round";
  ctxT.beginPath(); ctxT.moveTo(pin.x, pin.y); ctxT.lineTo(perno.x, perno.y); ctxT.stroke();
  ctxT.strokeStyle = "#5f7c93"; ctxT.lineWidth = 3;
  ctxT.beginPath(); ctxT.moveTo(pin.x, pin.y); ctxT.lineTo(perno.x, perno.y); ctxT.stroke();
}
function disegnaAlbero(cx, cy, angolo, raggio, faseExtra){
  ctxT.save(); ctxT.translate(cx, cy);
  const grad = ctxT.createRadialGradient(-8,-10,4,0,0,raggio+6);
  grad.addColorStop(0,"#e8f0f7"); grad.addColorStop(0.6,"#9fb2c3"); grad.addColorStop(1,"#5f768c");
  ctxT.fillStyle = grad;
  ctxT.beginPath(); ctxT.arc(0,0,raggio,0,Math.PI*2); ctxT.fill();
  ctxT.strokeStyle = "#39536a"; ctxT.lineWidth = 3; ctxT.stroke();
  ctxT.fillStyle = "#22384e";
  const nFori = 5;
  for(let k=0;k<nFori;k++){
    const a = angolo + (faseExtra||0) + k*(Math.PI*2/nFori);
    ctxT.beginPath(); ctxT.arc(Math.cos(a)*raggio*0.58, Math.sin(a)*raggio*0.58, Math.max(3,raggio*0.11), 0, Math.PI*2); ctxT.fill();
  }
  ctxT.fillStyle = "#31475e";
  ctxT.beginPath(); ctxT.arc(0,0,raggio*0.22,0,Math.PI*2); ctxT.fill();
  ctxT.restore();
}
function disegnaMotore(angolo, indice, info){
  const def = defMotore(indice);
  const W = tela.width, H = tela.height;
  ctxT.clearRect(0,0,W,H);
  const cx = W/2, cyBase = H*0.62;
  ctxT.fillStyle = "rgba(0,0,0,.35)";
  ctxT.beginPath(); ctxT.ellipse(cx, cyBase+235, 330, 30, 0, 0, Math.PI*2); ctxT.fill();
  const raffr = livelliDi(indice,"raffreddamento");
  const passoAlette = raffr >= 10 ? 12 : raffr >= 5 ? 15 : 18;
  const turboLv = livelliDi(indice,"turbo");
  const evidenzia = info.mancate > 6 ? (indice % Math.max(1,def.cyl)) : -1;
  const ordineId = ordineDi(indice).id;
  const baseOpt = {passoAlette, scalaValvole: 1 + livelliDi(indice,"valvole")/22,
                   attivo:true, accensione: info.accensione};
  const disp = def.disp, n = def.cyl;
  const disegna = (x,y,asse,fase,lunghezza,larghezza,ev) => {
    disegnaCilindro(x,y,asse,fase,angolo,Object.assign({},baseOpt,{lunghezza,larghezza,evidenziato:ev, base: lunghezzenzaBase(lunghezza)}));
  };
  function lunghezzenzaBase(l){ return 95; }
  if(disp === "radiale"){
    const dueFile = n >= 20;
    const perFila = dueFile ? n/2 : n;
    const raggioAlbero = dueFile ? 62 : 74;
    const lung = dueFile ? 165 : (n >= 12 ? 180 : 210);
    const larg = dueFile ? 46 : (n >= 12 ? 54 : 66);
    if(dueFile){
      for(let k=perFila-1;k>=0;k--){
        const a = -Math.PI/2 + (k + 0.5) * (Math.PI*2/perFila) + angolo*0.0;
        ctxT.globalAlpha = 0.55;
        disegnaCilindro(cx, cyBase+10, a, fasePerCilindro(k, perFila, disp, ordineId)+2.2, angolo, Object.assign({},baseOpt,{lunghezza:lung*0.82, larghezza:larg*0.85, base:92}));
        ctxT.globalAlpha = 1;
      }
    }
    for(let k=0;k<perFila;k++){
      const a = -Math.PI/2 + k * (Math.PI*2/perFila);
      disegnaCilindro(cx, cyBase+10, a, fasePerCilindro(k, perFila, disp, ordineId), angolo, Object.assign({},baseOpt,{lunghezza:lung, larghezza:larg, evidenziato:(k===evidenzia), base:105}));
    }
    disegnaAlbero(cx, cyBase+10, angolo, raggioAlbero, 0);
  } else if(disp === "V" || disp === "W"){
    const banche = disp === "V" ? [-0.62, 0.62] : [-0.98,-0.34,0.34,0.98];
    const perBanca = Math.max(1, Math.round(n / banche.length));
    const reps = Math.min(3, Math.max(2, Math.round(perBanca/2)));
    const cy = cyBase + 110;
    banche.forEach((scarto, b) => {
      const asse = -Math.PI/2 + scarto;
      for(let r = reps-1; r >= 0; r--){
        const sfals = (r - (reps-1)/2) * 26;
        const x = cx + Math.cos(asse+Math.PI/2)*sfals*0.4 + sfals*0.18;
        const y = cy + Math.sin(asse+Math.PI/2)*sfals*0.12 - r*7;
        ctxT.globalAlpha = r === reps-1 ? 1 : 0.72;
        disegnaCilindro(x, y, asse, fasePerCilindro(b*perBanca + r*2, n, disp, ordineId), angolo,
          Object.assign({},baseOpt,{lunghezza: disp==="W"?175:215, larghezza: disp==="W"?54:72, evidenziato:(b===0 && r===reps-1 && evidenzia===0), base:100}));
        ctxT.globalAlpha = 1;
      }
    });
    disegnaAlbero(cx, cy, angolo, 62, 0);
  } else if(disp === "boxer"){
    const cy = cyBase + 40;
    const perLato = Math.max(1, n/2);
    for(let lato = -1; lato <= 1; lato += 2){
      const asse = lato < 0 ? Math.PI : 0;
      for(let r = 0; r < perLato; r++){
        const yOff = (r - (perLato-1)/2) * 86;
        disegnaCilindro(cx, cy + yOff, asse, fasePerCilindro(r + (lato>0?perLato:0), n, disp, ordineId) + (lato>0?Math.PI:0), angolo,
          Object.assign({},baseOpt,{lunghezza:230, larghezza:70, evidenziato:false, base:105}));
      }
    }
    disegnaAlbero(cx, cy, angolo, 58, 0);
  } else {
    /* mono, parallelo, in linea: alberi in fila, cilindri verso l'alto */
    const spaziatura = clamp(720/Math.max(1,n), 118, 300);
    const x0 = cx - (n-1)*spaziatura/2;
    const y = cyBase + 150;
    const lung = n >= 5 ? 215 : 250;
    const larg = n === 1 ? 150 : n === 2 ? 112 : n >= 5 ? 64 : 84;
    for(let k = n-1; k >= 0; k--){
      disegnaCilindro(x0 + k*spaziatura, y, -Math.PI/2, fasePerCilindro(k, n, disp, ordineId), angolo,
        Object.assign({},baseOpt,{lunghezza:lung, larghezza:larg, evidenziato:(k===evidenzia), base:100}));
    }
    for(let k = 0; k < n; k++) disegnaAlbero(x0 + k*spaziatura, y, angolo, n === 1 ? 58 : 40, fasePerCilindro(k, n, disp, ordineId));
  }
  /* turbocompressore visibile quando installato */
  if(turboLv > 0){
    const tx = cx + (disp === "radiale" ? 315 : 255);
    const ty = cyBase + 150;
    const rTurbo = 26 + turboLv*2.4;
    ctxT.save(); ctxT.translate(tx, ty);
    ctxT.strokeStyle = "#7dd3fc"; ctxT.lineWidth = 5;
    ctxT.beginPath(); ctxT.arc(0,0,rTurbo,0,Math.PI*2); ctxT.stroke();
    ctxT.strokeStyle = "#cfe5f2"; ctxT.lineWidth = 3;
    for(let k=0;k<6;k++){
      const a = angolo*2 + k*Math.PI/3;
      ctxT.beginPath(); ctxT.moveTo(0,0); ctxT.lineTo(Math.cos(a)*rTurbo*0.85, Math.sin(a)*rTurbo*0.85); ctxT.stroke();
    }
    ctxT.restore();
  }
}

/* ---------- Simulazione in tempo reale ---------- */
let giriAttuali = 0;
let angoloAlbero = 0;
let premuto = false;
let temperaturaAttuale = 22;
let accumuloPopup = 0, timerPopup = 0;
let calcCorrente = null;
let gruppoSelezionato = 0;
let quantitaAcquisto = 1;
let ultimoAggiornamentoUI = 0;

function formattaCv(v){
  if(v >= 1000) return formattaGrande(v);
  if(v >= 100) return dec1(v);
  if(v >= 10) return dec1(v);
  return dec2(v).replace(/0$/, "").replace(/,$/, "");
}
function formattaPercentuale(v){ return dec1(v) + "%"; }

function aggiornaSim(dt){
  const i = S.motoreCorrente;
  const def = defMotore(i);
  calcCorrente = calcolaMotore(i);
  const inAccelerazione = premuto || S.autoRev;
  const giriIdle = Math.max(550, def.giriMax*0.06);
  const target = inAccelerazione ? def.giriMax*0.985 : giriIdle;
  const velocita = inAccelerazione ? 2.0 : 0.9;
  giriAttuali += (target - giriAttuali) * (1 - Math.exp(-dt*velocita));
  if(giriAttuali < 0) giriAttuali = 0;
  angoloAlbero += (giriAttuali/60) * Math.PI*2 * dt;
  const norm = clamp(giriAttuali/def.giriMax, 0, 1);
  /* guadagno */
  const guadagno = calcCorrente.reddito/60 * dt * (0.30 + 1.95*norm*norm);
  S.soldi += guadagno;
  accumuloPopup += guadagno;
  timerPopup += dt;
  if(timerPopup >= 1){
    timerPopup = 0;
    if(accumuloPopup >= 1){
      if(norm > 0.2){
        const el = $("#popupGuadagno");
        el.textContent = "+" + soldi(accumuloPopup);
        el.classList.remove("vola"); void el.offsetWidth; el.classList.add("vola");
      }
      accumuloPopup = 0;
    }
  }
  /* temperatura */
  const tempTarget = clamp(52 + 62*norm*norm*(1.28 - calcCorrente.sottosistemi.surriscaldamento*0.55) + (calcCorrente.battito ? 13 : 0), 20, 128);
  temperaturaAttuale += (tempTarget - temperaturaAttuale) * Math.min(1, dt*0.5);
  /* statistiche obiettivi */
  if(norm > 0.55){
    S.statistiche.secondiAccelerata += dt;
    aggiungiObiettivo("giri", dt);
  }
  AudioMotore.aggiorna(norm, giriAttuali, def, inAccelerazione ? 1 : 0.2);
  /* aghi */
  $("#agoContagiri").style.transform = "rotate(" + (-75 + 150*norm) + "deg)";
  const cvOra = calcCorrente.cv * (0.10 + 0.90*Math.pow(norm, 1.35));
  const normPot = clamp(cvOra/Math.max(1, def.obCv), 0, 1);
  $("#agoPotenza").style.transform = "rotate(" + (-75 + 150*normPot) + "deg)";
  disegnaMotore(angoloAlbero, i, {mancate: calcCorrente.mancatePct, accensione: 0.25 + norm});
  /* testi a frequenza ridotta */
  ultimoAggiornamentoUI += dt;
  if(ultimoAggiornamentoUI > 0.12){
    ultimoAggiornamentoUI = 0;
    aggiornaTestiMotore(def, calcCorrente, norm, cvOra);
    aggiornaBarraObiettivi();
  }
}
function aggiornaTestiMotore(def, calc, norm, cvOra){
  $("#uiGiri").textContent = formattaIntero(giriAttuali);
  $("#uiCoppia").innerHTML = formattaCv(Math.max(0, cvOra*7120/Math.max(300,giriAttuali))) + " <span class='unita'>Nm</span>";
  $("#uiTemperatura").innerHTML = Math.round(temperaturaAttuale) + " <span class='unita'>°C</span>";
  $("#marcatoreTemperatura").style.left = clamp((temperaturaAttuale-40)/90*100, 0, 100) + "%";
  $("#uiPotenza").textContent = formattaCv(cvOra);
  $("#uiEfficienza").textContent = dec1(calc.eff) + "%";
  $("#uiObiettivoEff").textContent = "≥ " + dec1(def.obEff);
  $("#barraEfficienzaMini").style.width = clamp(calc.eff/45*100,0,100) + "%";
  const reg = regolazioneDi(S.motoreCorrente);
  $("#uiMiscela").textContent = dec1(reg.miscela);
  const stato = reg.miscela < 13 ? "RICCA" : reg.miscela > 16.5 ? "MAGRA" : "BUONA";
  const elStato = $("#uiStatoMiscela");
  elStato.textContent = stato;
  elStato.style.color = stato === "BUONA" ? "var(--verde)" : "var(--ambra)";
  $("#marcatoreMiscela").style.left = clamp((reg.miscela-9)/11*100,0,100) + "%";
  $("#uiMancate").textContent = Math.round(calc.mancatePct) + "%";
  $("#uiMancate").style.opacity = calc.mancatePct > 8 ? 1 : 0.65;
  const anello = $("#anelloAuto");
  const riemp = S.autoRev ? 0 : norm;
  anello.style.strokeDashoffset = (94.2*(1-riemp)).toFixed(1);
  anello.style.stroke = S.autoRev ? "#ffb84d" : "";
  aggiornaIntestazione(calc);
  aggiornaBarreCertificazione(def, calc);
}
function aggiornaIntestazione(calc){
  calc = calc || calcolaMotore(S.motoreCorrente);
  const def = defMotore(S.motoreCorrente);
  $("#uiTrofei").textContent = formattaIntero(S.trofei);
  $("#uiGemme").textContent = formattaIntero(S.gemme);
  $("#uiSoldi").textContent = soldi(S.soldi);
  let nome = def.nome;
  if(S.prestigio > 0) nome += " Mk " + numeroRomano(S.prestigio+1);
  $("#uiNomeMotore").textContent = nome;
  $("#uiReddito").innerHTML = soldi(calc.reddito) + " <span>/min</span>";
}
function numeroRomano(n){
  const tabella = [[10,"X"],[9,"IX"],[5,"V"],[4,"IV"],[1,"I"]];
  let s = "";
  for(const [v,r] of tabella){ while(n >= v){ s += r; n -= v; } }
  return s;
}
function aggiornaBarreCertificazione(def, calc){
  $("#uiPosizione").textContent = (S.motoreCorrente+1) + "/24";
  const st = S.stelle[S.motoreCorrente] || 0;
  $("#uiStelle").innerHTML = [1,2,3].map(k => "<span class='"+(k<=st?"piena":"")+"'>★</span>").join("");
  $("#barraPotenza").style.width = clamp(calc.rapportoCv*100,0,100) + "%";
  $("#uiBarraPotenzaTesto").textContent = formattaCv(calc.cv) + " / " + formattaCv(def.obCv) + " CV";
  $("#barraEfficienza").style.width = clamp(calc.rapportoEff*100,0,100) + "%";
  $("#uiBarraEfficienzaTesto").textContent = dec1(calc.eff) + " / " + dec1(def.obEff) + "%";
  const btn = $("#btnCertifica");
  if(S.certificati[S.motoreCorrente]){
    btn.disabled = false; btn.classList.add("pronta");
    btn.textContent = S.motoreCorrente >= 23 ? "RICOSTRUISCI LA SCALA (Mk " + numeroRomano(S.prestigio+2) + ")" : "COSTRUISCI IL PROSSIMO MOTORE ▶";
  } else if(calc.certificabile){
    btn.disabled = false; btn.classList.add("pronta");
    btn.textContent = "CERTIFICA IL MOTORE ✓";
  } else {
    btn.disabled = true; btn.classList.remove("pronta");
    btn.textContent = calc.rapportoCv < 1 ? "CERTIFICAZIONE NON PRONTA — MANCA POTENZA" : "CERTIFICAZIONE NON PRONTA — MANCA EFFICIENZA";
  }
}

/* ---------- Schermata MOTORE: componenti ---------- */
function renderizzaGruppi(calc){
  const migliore = calc.comps.find(c => c.id === calc.colloCompId);
  $("#uiGruppiComponenti").innerHTML = GRUPPI.map((g, gi) => {
    const comps = calc.comps.filter(c => c.gruppo === gi);
    const disponibili = comps.filter(c => livelliDi(S.motoreCorrente, c.id) < c.max && !componenteBloccato(S.motoreCorrente, c)).length;
    const haStella = migliore && migliore.gruppo === gi;
    return "<button class='scheda-gruppo "+(gi===gruppoSelezionato?"attiva":"")+"' data-gruppo='"+gi+"'>" +
      (haStella ? "<span class='stelletta'>★</span> " : "") + escapeHtml(g.nome) +
      (disponibili ? "<span class='contatore'>" + disponibili + "</span>" : "") +
      "</button>";
  }).join("");
  $$("#uiGruppiComponenti .scheda-gruppo").forEach(b => b.addEventListener("click", () => {
    gruppoSelezionato = parseInt(b.dataset.gruppo, 10);
    renderizzaComponenti();
  }));
}
function renderizzaComponenti(){
  const i = S.motoreCorrente;
  const calc = calcolaMotore(i);
  renderizzaGruppi(calc);
  /* suggerimento dinamico */
  const compCollo = calc.comps.find(c => c.id === calc.colloCompId);
  let testoSuggerimento;
  if(calc.battito) testoSuggerimento = "Battito in testa: riduci l'anticipo al banco oppure migliora il raffreddamento.";
  else if(calc.mancatePct > 8) testoSuggerimento = "Mancate accensioni (" + Math.round(calc.mancatePct) + "%): migliora " + (compCollo ? compCollo.nome.toLowerCase() : "le candele") + " per una scintilla più pulita.";
  else testoSuggerimento = (ETICHETTE_COLLO[calc.colloTipo] || "") + " Consigliato: " + (compCollo ? compCollo.nome.toLowerCase() : "");
  $("#uiSuggerimento").textContent = testoSuggerimento;
  const lista = calc.comps.filter(c => c.gruppo === gruppoSelezionato);
  $("#uiComponenti").innerHTML =
    "<div class='riga-bottoni' style='grid-column:1/-1; margin-bottom:2px;'>" +
      "<button class='btn-scuro' id='btnQuantita1' style='padding:7px; font-size:12px;'>Acquisto singolo</button>" +
      "<button class='btn-scuro' id='btnQuantita10' style='padding:7px; font-size:12px;'>Acquisto ×10</button>" +
    "</div>" +
    lista.map(c => {
      const lv = livelliDi(i, c.id);
      const bloccato = componenteBloccato(i, c);
      const maxed = lv >= c.max;
      const costo = costoComponente(i, c, lv);
      const puoComprare = !bloccato && !maxed && S.soldi >= costo;
      const tag = lv === 0 ? "DI SERIE" : (maxed ? "AL MASSIMO" : "POTENZIATO");
      let delta = "";
      if(c.cv > 0.001) delta += "+" + dec1(c.cv*100) + "% potenza";
      if(c.eff > 0.02) delta += (delta ? " · " : "") + "+" + dec1(c.eff*1.5) + " punti efficienza";
      let corpo;
      if(bloccato){
        corpo = "<div class='blocco-testo'>🔒 Richiede<br><b>" + escapeHtml(bloccato.reqNome) + " livello " + bloccato.lvRichiesto + "</b></div>";
      } else if(maxed){
        corpo = "<button class='btn-compra' disabled>AL MASSIMO ✓</button>";
      } else {
        corpo = "<button class='btn-compra' data-compra='"+c.id+"' "+(puoComprare?"":"disabled")+">" +
          (delta ? "<span class='delta'>" + delta + "</span>" : "") + soldi(costo) + "</button>";
      }
      return "<div class='carta-componente "+(c.id===calc.colloCompId && !bloccato ? "migliore":"")+(bloccato?" bloccato":"")+"'>" +
        (c.id===calc.colloCompId && !bloccato ? "<div class='etichetta-migliore'>★ MIGLIORE</div>" : "") +
        "<div class='nome-componente'>" + escapeHtml(c.nome) + "</div>" +
        "<div class='riga-livello'><span class='tag-livello "+(lv>0?"toccato":"")+"'>" + tag + "</span><span class='pipette'>" + lv + "/" + c.max + "</span></div>" +
        "<div class='desc-componente'>" + escapeHtml(c.desc) + "</div>" +
        corpo + "</div>";
    }).join("");
  const b1 = $("#btnQuantita1"), b10 = $("#btnQuantita10");
  if(b1 && b10){
    const stile = (btn, attivo) => { btn.style.borderColor = attivo ? "var(--azzurro)" : ""; btn.style.color = attivo ? "var(--azzurro)" : ""; };
    stile(b1, quantitaAcquisto===1); stile(b10, quantitaAcquisto===10);
    b1.addEventListener("click", () => { quantitaAcquisto = 1; renderizzaComponenti(); });
    b10.addEventListener("click", () => { quantitaAcquisto = 10; renderizzaComponenti(); });
  }
  $$("#uiComponenti [data-compra]").forEach(b => b.addEventListener("click", () => compraComponente(b.dataset.compra)));
  aggiornaBarreCertificazione(defMotore(i), calc);
}
function compraComponente(id){
  const i = S.motoreCorrente;
  const comp = componentiPerMotore(MOTORI[i]).find(c => c.id === id);
  if(!comp) return;
  if(!S.parti[i]) S.parti[i] = {};
  let comprati = 0;
  for(let k = 0; k < quantitaAcquisto; k++){
    const lv = livelliDi(i, id);
    if(lv >= comp.max || componenteBloccato(i, comp)) break;
    const costo = costoComponente(i, comp, lv);
    if(S.soldi < costo) break;
    S.soldi -= costo;
    S.parti[i][id] = lv + 1;
    comprati++;
  }
  if(comprati > 0){
    S.statistiche.miglioramenti += comprati;
    aggiungiObiettivo("componenti", comprati);
    aggiungiEsperienzaPass(comprati * 2);
    salvaTraUnPo();
    renderizzaComponenti();
    aggiornaIntestazione();
  } else {
    mostraToast("Fondi insufficienti per questo componente.");
  }
}

/* ---------- Modali, messaggi, ricompense ---------- */
function escapeHtml(s){
  return String(s).replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
}
let timerToast = null;
function mostraToast(testo){
  const t = $("#toast");
  t.textContent = testo;
  t.classList.add("visibile");
  if(timerToast) clearTimeout(timerToast);
  timerToast = setTimeout(() => t.classList.remove("visibile"), 2600);
}
function apriModale(html){
  const radice = $("#radiceModale");
  radice.innerHTML = "<div class='sfondo-modale' id='sfondoModale'><div class='finestra-modale'>" + html + "</div></div>";
  $("#sfondoModale").addEventListener("click", (e) => { if(e.target.id === "sfondoModale") chiudiModale(); });
  const chiudi = $("#btnChiudiModale");
  if(chiudi) chiudi.addEventListener("click", chiudiModale);
}
function chiudiModale(){ $("#radiceModale").innerHTML = ""; }
function applicaRicompense(premi){
  if(!premi) return;
  if(premi.gemme) S.gemme += premi.gemme;
  if(premi.soldi) S.soldi += premi.soldi;
  if(premi.chiaveGrigia) S.chiavi.grigia += premi.chiaveGrigia;
  if(premi.chiaveViola) S.chiavi.viola += premi.chiaveViola;
  if(premi.chiaveOro) S.chiavi.oro += premi.chiaveOro;
  if(premi.trofei) S.trofei += premi.trofei;
  salvaTraUnPo();
}
function testoRicompense(premi){
  const parti = [];
  if(premi.gemme) parti.push("◆ " + premi.gemme);
  if(premi.soldi) parti.push(soldi(premi.soldi));
  if(premi.chiaveGrigia) parti.push("🔑 " + premi.chiaveGrigia + " grigia");
  if(premi.chiaveViola) parti.push("🔑 " + premi.chiaveViola + " viola");
  if(premi.chiaveOro) parti.push("🔑 " + premi.chiaveOro + " oro");
  if(premi.trofei) parti.push("🏆 " + premi.trofei);
  return parti.join(" · ");
}

/* ---------- Obiettivi giornalieri, calendario, pass ---------- */
function controllaGiorno(){
  const oggi = chiaveData();
  if(S.obiettivi.data !== oggi){
    S.obiettivi = {data:oggi, valori:{giri:0, componenti:0, gare:0, casse:0}, riscossi:{}};
    S.cassaExtra = {data:oggi, usate:0};
    S.ruotaData = "";
  }
  if(!S.ruotaData) S.ruotaData = "";
}
function aggiungiObiettivo(id, quantita){
  controllaGiorno();
  if(S.obiettivi.valori[id] === undefined) return;
  S.obiettivi.valori[id] += quantita;
  salvaTraUnPo();
}
function livelloPass(){
  return clamp(Math.floor(S.pass.esperienza/100) + 1, 1, 10);
}
function aggiungiEsperienzaPass(punti){
  const prima = livelloPass();
  S.pass.esperienza += punti;
  const dopo = livelloPass();
  if(dopo > prima){
    mostraToast("Pass Stagione: livello " + dopo + " raggiunto! Riscuoti la ricompensa.");
    if(window.navigator && navigator.vibrate) navigator.vibrate(60);
  }
  salvaTraUnPo();
}
function aggiornaBarraObiettivi(){
  controllaGiorno();
  let completati = 0, pronti = 0;
  for(const o of OBIETTIVI){
    const v = S.obiettivi.valori[o.id] || 0;
    if(v >= o.traguardo) completati++;
    if(v >= o.traguardo && !S.obiettivi.riscossi[o.id]) pronti++;
  }
  const bar = $("#barraObiettivi");
  bar.innerHTML = "<button id='btnApriObiettivi'>🎯 Obiettivi giornalieri <b>" + completati + "/4</b>" +
    (pronti ? " · <b style='color:var(--ambra)'>"+pronti+" premi pronti</b>" : "") + "</button>";
  $("#btnApriObiettivi").addEventListener("click", apriModaleAttivita);
  const regaloPronto = (Date.now() - (S.regaloGratuitoTs||0)) > 4*3600*1000 || !S.regaloGratuitoTs;
  const pC = $("#pallinoCasse"); if(pC) pC.classList.toggle("visibile", regaloPronto);
  const pB = $("#pallinoBanco"); if(pB) pB.classList.toggle("visibile", S.tentativi.num >= 5);
}
function apriModaleAttivita(){
  controllaGiorno();
  const obiettiviHtml = OBIETTIVI.map(o => {
    const v = Math.min(o.traguardo, Math.floor(S.obiettivi.valori[o.id] || 0));
    const fatto = (S.obiettivi.valori[o.id] || 0) >= o.traguardo;
    const riscosso = !!S.obiettivi.riscossi[o.id];
    return "<div class='riga-obiettivo'><div class='icona-obiettivo'>" + o.icona + "</div>" +
      "<div class='testi'><div class='nome-obiettivo'>" + escapeHtml(o.nome) + "</div>" +
      "<div class='barra-sottile'><i style='width:"+clamp(v/o.traguardo*100,0,100)+"%'></i></div>" +
      "<div class='premi'>Premio: " + testoRicompense(o.premi) + " · " + v + "/" + o.traguardo + " " + o.unita + "</div></div>" +
      "<button class='btn-riscatta' data-obiettivo='"+o.id+"' " + ((fatto && !riscosso) ? "" : "disabled") + ">" + (riscosso ? "SCOSSO" : "RISCUOTI") + "</button></div>";
  }).join("");
  const liv = livelloPass();
  const progressoLivello = (S.pass.esperienza % 100);
  const passHtml = PASS_LIVELLI.map((p, idx) => {
    const livello = idx + 1;
    const ottenuta = S.pass.riscossi.includes(livello);
    const sbloccata = liv >= livello;
    return "<div class='pass-cella "+(sbloccata?"ottenuta":"")+"'><span class='num'>" + livello + "</span>" + testoRicompense(p) +
      (sbloccata && !ottenuta ? "<br><button class='btn-riscatta' style='margin-top:5px; padding:4px 8px;' data-pass='"+livello+"'>RISCUOTI</button>" : "") +
      (ottenuta ? "<br><span style='color:var(--verde); font-weight:900;'>OK</span>" : "") + "</div>";
  }).join("");
  apriModale(
    "<h2>🎯 Attività giornaliere</h2>" +
    "<div class='testo'>Completa gli obiettivi per guadagnare gettoni e chiavi. Le gare vinte e le casse aperte contano subito.</div>" +
    "<div class='sezione-titolo'>Obiettivi di oggi</div>" + obiettiviHtml +
    "<div class='sezione-titolo'>Ruota della fortuna</div>" +
    "<div id='contenitoreRuota'><div class='ruota' id='ruotaFortuna'><div class='centro'>GIRA</div></div></div>" +
    "<button class='btn-viola' id='btnGiraRuota' style='width:100%;' " + (S.ruotaData === chiaveData() ? "disabled" : "") + ">" + (S.ruotaData === chiaveData() ? "Hai già girato oggi" : "GIRA LA RUOTA (free)") + "</button>" +
    "<div class='sezione-titolo'>Ricompensa giornaliera</div>" +
    "<div class='testo'>Premio del giorno " + ((S.calendario.giorno||0)+1) + ": <b>" + testoRicompense(PREMI_CALENDARIO[S.calendario.giorno||0]) + "</b></div>" +
    "<button class='btn-verde' id='btnRiscuotiCalendario' style='width:100%;' " + (S.calendario.dataUltimoRiscatto === chiaveData() ? "disabled" : "") + ">" + (S.calendario.dataUltimoRiscatto === chiaveData() ? "GIÀ RISCOSSO OGGI" : "RISCUOTI IL PREMIO DI OGGI") + "</button>" +
    "<div class='sezione-titolo'>Pass Stagione — livello " + liv + "</div>" +
    "<div class='barra-sottile verde' style='margin-bottom:9px;'><i style='width:"+progressoLivello+"%'></i></div>" +
    "<div class='pass-livelli'>" + passHtml + "</div>" +
    "<div class='testo'>Guadagni esperienza giocando: accelerando, migliorando componenti, gareggiando e aprendo casse. Il tracciato Elite è una caratteristica a pagamento della versione originale e qui è solo dimostrativo.</div>" +
    "<button class='btn-scuro' id='btnChiudiModale' style='width:100%; margin-top:6px;'>CHIUDI</button>"
  );
  $$("#radiceModale [data-obiettivo]").forEach(b => b.addEventListener("click", () => {
    const o = OBIETTIVI.find(x => x.id === b.dataset.obiettivo);
    if(o && !S.obiettivi.riscossi[o.id]){
      S.obiettivi.riscossi[o.id] = true;
      applicaRicompense(o.premi);
      mostraToast("Obiettivo completato: " + testoRicompense(o.premi));
      salva(); apriModaleAttivita(); aggiornaIntestazione();
    }
  }));
  $$("#radiceModale [data-pass]").forEach(b => b.addEventListener("click", () => {
    const liv2 = parseInt(b.dataset.pass, 10);
    if(!S.pass.riscossi.includes(liv2)){
      S.pass.riscossi.push(liv2);
      applicaRicompense(PASS_LIVELLI[liv2-1]);
      mostraToast("Ricompensa Pass riscossa: " + testoRicompense(PASS_LIVELLI[liv2-1]));
      salva(); apriModaleAttivita(); aggiornaIntestazione();
    }
  }));
  const btnRuota = $("#btnGiraRuota");
  if(btnRuota && !btnRuota.disabled) btnRuota.addEventListener("click", giraRuota);
  const btnCal = $("#btnRiscuotiCalendario");
  if(btnCal && !btnCal.disabled) btnCal.addEventListener("click", () => {
    const oggi = chiaveData();
    if(S.calendario.dataUltimoRiscatto === oggi) return;
    const premio = PREMI_CALENDARIO[S.calendario.giorno || 0];
    S.calendario.dataUltimoRiscatto = oggi;
    S.calendario.giorno = ((S.calendario.giorno || 0) + 1) % 7;
    applicaRicompense(premio);
    mostraToast("Premio giornaliero: " + testoRicompense(premio));
    salva(); apriModaleAttivita(); aggiornaIntestazione();
  });
}
function giraRuota(){
  const oggi = chiaveData();
  if(S.ruotaData === oggi) return;
  S.ruotaData = oggi;
  const premi = [
    {gemme:15}, {soldi:0}, {gemme:30}, {chiaveGrigia:1}, {gemme:10}, {chiaveViola:1}, {gemme:75}, {soldi:0}
  ];
  const indice = Math.floor(Math.random()*8);
  const gradiBase = 360*5;
  const gradiSettore = indice*45 + 22;
  const ruota = $("#ruotaFortuna");
  if(ruota) ruota.style.transform = "rotate(" + (gradiBase - gradiSettore) + "deg)";
  const btn = $("#btnGiraRuota");
  if(btn){ btn.disabled = true; btn.textContent = "STA GIRANDO..."; }
  setTimeout(() => {
    const premio = premi[indice];
    if(premio.soldi === 0 && !premio.gemme && !premio.chiaveGrigia && !premio.chiaveViola){
      mostraToast("La ruota si ferma su un settore vuoto. Riprova domani!");
    } else {
      applicaRicompense(premio);
      mostraToast("La ruota premia: " + testoRicompense(premio) + "!");
    }
    salva(); aggiornaIntestazione();
    const b = $("#btnGiraRuota"); if(b) b.textContent = "HAI GIÀ GIRATO OGGI";
  }, 2800);
}

/* ---------- Certificazione e avanzamento ---------- */
function certificaMotore(){
  const i = S.motoreCorrente;
  const calc = calcolaMotore(i);
  if(S.certificati[i] || !calc.certificabile) return;
  const minRap = Math.min(calc.rapportoCv, calc.rapportoEff);
  const stelle = minRap >= 1.30 ? 3 : minRap >= 1.15 ? 2 : 1;
  S.certificati[i] = true;
  S.stelle[i] = stelle;
  S.trofei += stelle;
  aggiungiEsperienzaPass(25);
  salva();
  if(window.navigator && navigator.vibrate) navigator.vibrate([40,40,80]);
  mostraToast("Motore certificato! ★".repeat(stelle));
  apriModale(
    "<h2>✓ Motore certificato</h2>" +
    "<div class='testo'><b>" + escapeHtml(defMotore(i).nome) + "</b> ha superato entrambi i test al limite di giri.</div>" +
    "<div class='riga-obiettivo'><div class='testi'><div class='nome-obiettivo'>Potenza</div><div class='premi'>"+formattaCv(calc.cv)+" / "+formattaCv(defMotore(i).obCv)+" CV</div></div></div>" +
    "<div class='riga-obiettivo'><div class='testi'><div class='nome-obiettivo'>Efficienza</div><div class='premi'>"+dec1(calc.eff)+" / "+dec1(defMotore(i).obEff)+"%</div></div></div>" +
    "<div class='riga-obiettivo'><div class='testi'><div class='nome-obiettivo'>Stelle guadagnate</div><div class='premi' style='font-size:18px; color:var(--ambra);'>★".repeat(stelle) + "☆".repeat(3-stelle) + "</div></div></div>" +
    "<div class='testo'><i>Sapevi che...?</i> " + escapeHtml(defMotore(i).fatto) + "</div>" +
    "<button class='btn-verde' id='btnChiudiModale' style='width:100%;'>TORNA IN OFFICINA</button>"
  );
  renderizzaComponenti(); aggiornaIntestazione(); renderizzaCollezione();
}
function costruisciProssimo(){
  const i = S.motoreCorrente;
  if(!S.certificati[i]) return;
  if(i >= 23){
    apriModale(
      "<h2>♻ Ricostruzione completa</h2>" +
      "<div class='testo'>Hai certificato tutti e 24 i motori, compreso il Ceppo-28. Puoi <b>ricostruire l'intera scala</b> come <b>Mk " + numeroRomano(S.prestigio+2) + "</b>: obiettivi di potenza più alti, costi e redditi scalati.<br><br>Conserverai: <b>carte, ricerche, lega, gettoni e chiavi</b>. Si azzerano: componenti installati e certificazioni.</div>" +
      "<div class='riga-bottoni'><button class='btn-scuro' id='btnAnnullaRicostruzione'>ANNULLA</button><button class='btn-verde' id='btnConfermaRicostruzione'>RICOSTRUISCI</button></div>"
    );
    $("#btnAnnullaRicostruzione").addEventListener("click", chiudiModale);
    $("#btnConfermaRicostruzione").addEventListener("click", () => {
      S.prestigio++;
      S.certificati = []; S.stelle = []; S.parti = {};
      S.motoreCorrente = 0;
      gruppoSelezionato = 0;
      if(S.banchiSbloccati >= 2 && !S.banchi[1]){ /* il banco 2 resta da acquistare */ }
      salva(); chiudiModale();
      mostraToast("Scala ricostruita come Mk " + numeroRomano(S.prestigio+1) + "! Obiettivi più ambiziosi.");
      renderizzaComponenti(); renderizzaCollezione(); aggiornaIntestazione();
    });
    return;
  }
  S.motoreCorrente = i + 1;
  gruppoSelezionato = 0;
  giriAttuali = 0;
  salva();
  const def = defMotore(S.motoreCorrente);
  apriModale(
    "<h2>🔧 Nuovo motore in officina</h2>" +
    "<div class='testo'><b style='font-size:17px;'>" + escapeHtml(def.nome) + "</b><br>" + def.cc.toLocaleString("it-IT") + " cc · " + " " + testoCilindri(def.cyl) + " · " + escapeHtml(DISPOSIZIONI[def.disp]) + " · " + def.tempi + " tempi</div>" +
    "<div class='testo'><i>" + escapeHtml(def.tratto) + "</i></div>" +
    "<div class='testo'><i>Sapevi che...?</i> " + escapeHtml(def.fatto) + "</div>" +
    "<button class='btn-verde' id='btnChiudiModale' style='width:100%;'>COMINCIAMO A COSTRUIRLO</button>"
  );
  renderizzaComponenti(); aggiornaIntestazione(); renderizzaCollezione();
  if(S.motoreCorrente === 5) setTimeout(() => mostraToast("Dal sesto motore: Coppa Settimanale e eventi giornalieri sbloccati al banco!"), 600);
}

/* ---------- CASSE e CARTE ---------- */
let filtroCarta = "tutte";
function costoCassaValuta(cassa){
  const def = defMotore(S.motoreCorrente);
  const calc = calcolaMotore(S.motoreCorrente);
  if(cassa.id === "base") return {tipo:"soldi", importo: Math.round(calc.reddito*16)};
  if(cassa.id === "premium") return {tipo:"gemme", importo:150};
  return {tipo:"gemme", importo:400};
}
function regaloPronto(){
  return !S.regaloGratuitoTs || (Date.now() - S.regaloGratuitoTs) > 4*3600*1000;
}
function cassaGratuitaPronta(){
  return !S.cassaGratuitaTs || Date.now() >= S.cassaGratuitaTs;
}
function renderizzaCasse(){
  const def = defMotore(S.motoreCorrente);
  const restoRegalo = regaloPronto() ? 0 : (4*3600*1000 - (Date.now()-S.regaloGratuitoTs))/1000;
  const restoGratuita = cassaGratuitaPronta() ? 0 : (S.cassaGratuitaTs - Date.now())/1000;
  controllaGiorno();
  const extraRimaste = Math.max(0, 3 - (S.cassaExtra.usate || 0));
  let html = "";
  html += "<div class='riga-valute'>" +
    "<div class='valuta-gemme'><span style='font-size:17px;'>◆</span> " + formattaIntero(S.gemme) + " <button class='btn-piu' id='btnNegozioGemme'>+</button></div>" +
    "<div class='chiavi'>" +
      "<span class='chiave'>🔑 " + S.chiavi.grigia + "</span>" +
      "<span class='chiave viola-t'>🔑 " + S.chiavi.viola + "</span>" +
      "<span class='chiave oro-t'>🔑 " + S.chiavi.oro + "</span>" +
    "</div></div>";
  html += "<div class='griglia-regali'>";
  html += "<div class='carta-regalo'><div class='icona-grande'>🎁</div><div class='titolo'>REGALO GIORNALIERO</div>" +
    "<div class='sotto'>◆ +16 · 🔑 +1</div>" +
    "<button class='btn-verde' id='btnRegalo' " + (regaloPronto() ? "" : "disabled") + ">" + (regaloPronto() ? "RISCUOTI" : "TRA " + durataBreve(restoRegalo).toUpperCase()) + "</button></div>";
  html += "<div class='carta-regalo'><div class='icona-grande'>🧰</div><div class='titolo'>CASSA GRATUITA</div>" +
    "<div class='sotto'>BASE · " + (cassaGratuitaPronta() ? "1 pronta" : "tra " + durataBreve(restoGratuita)) + "</div>" +
    "<button class='btn-scuro' id='btnCassaGratuita' " + (cassaGratuitaPronta() ? "" : "disabled") + " style='color:var(--verde); border-color:#1f7a55;'>APRI</button></div>";
  html += "<div class='carta-regalo'><div class='icona-grande'>🧰</div><div class='titolo'>CASSA EXTRA</div>" +
    "<div class='sotto'>BASE · " + extraRimaste + " rimaste oggi</div>" +
    "<button class='btn-scuro' id='btnCassaExtra' " + (extraRimaste > 0 ? "" : "disabled") + ">▶ GUARDA</button></div>";
  html += "</div>";
  html += "<div class='griglia-casse'>";
  for(const cassa of CASSE){
    const chiaveNome = cassa.chiave;
    const nChiavi = S.chiavi[chiaveNome];
    const costoV = costoCassaValuta(cassa);
    const puoChiave = nChiavi >= cassa.costoChiave;
    const puoValuta = costoV.tipo === "soldi" ? S.soldi >= costoV.importo : S.gemme >= costoV.importo;
    /* barra probabilità */
    const barre = RARITA.map(r => {
      const p = cassa.probabilita[r.id] || 0;
      return "<i style='width:"+p+"%; background:"+r.colore+";'></i>";
    }).join("");
    /* garanzia principale */
    let contatore = 0, soglia = 10;
    if(cassa.id === "base"){ contatore = S.contatoriCassa.base; soglia = 10; }
    if(cassa.id === "premium"){ contatore = S.contatoriCassa.premiumLeggendaria; soglia = 20; }
    if(cassa.id === "suprema"){ contatore = S.contatoriCassa.suprema; soglia = 25; }
    const pips = Array.from({length:10}, (_,k) => {
      const pieni = Math.floor(clamp(contatore/soglia,0,1)*10);
      return "<i class='"+(k < pieni ? "pieno":"")+"' style='--rarita:"+RARITA.find(r=>r.id===(cassa.garanzia?cassa.garanzia.rarita:"rara")).colore+"'></i>";
    }).join("");
    let extraGaranzia = "";
    if(cassa.id === "premium"){
      extraGaranzia = "<div class='riga-garanzia'><span style='color:#c07cff;'>EPICA</span><span style='color:#a9c6d8;'>ogni 10</span></div>" +
        "<div class='pista-pity'>" + Array.from({length:10},(_,k)=>"<i class='"+(k < S.contatoriCassa.premiumEpica%10 ? "pieno":"")+"' style='--rarita:#c07cff'></i>").join("") + "</div>";
    }
    const classe = cassa.id === "premium" ? "viola" : cassa.id === "suprema" ? "oro" : "";
    const stileLarghezza = cassa.id === "suprema" ? " style='grid-column:1/-1'" : "";
    html += "<div class='carta-cassa "+classe+"'"+stileLarghezza+">" +
      "<div style='display:flex; justify-content:space-between; align-items:flex-start;'><div><div class='nome' style='color:"+(cassa.id==="base"?"#eaf6ff":cassa.id==="premium"?"#c07cff":"#ffb84d")+"'>"+cassa.nome+"</div><div class='sott-nome'>"+escapeHtml(cassa.sottotitolo)+"</div></div>" +
      "<button class='btn-scuro' style='padding:4px 10px; border-radius:50%;' data-info-cassa='"+cassa.id+"'>i</button></div>" +
      "<div class='icona-cassa'>" + cassa.icona + "</div>" +
      "<div class='barra-probabilita'>" + barre + "</div>" +
      "<div class='riga-garanzia'><span style='color:"+(RARITA.find(r=>r.id===cassa.garanzia.rarita)||{}).colore+"'>"+cassa.garanzia.etichetta+" GARANTITA</span><span style='color:#a9c6d8;'>ogni "+cassa.garanzia.dopo+"</span></div>" +
      "<div class='pista-pity'>" + pips + "</div>" + extraGaranzia +
      "<div class='riga-costo'><span>CHIAVE ×" + cassa.costoChiave + " ("+chiaveNome+")</span><button class='btn-verde' style='padding:7px 13px;' data-apri-chiave='"+cassa.id+"' "+(puoChiave?"":"disabled")+">APRI · 🔑"+nChiavi+"</button></div>" +
      "<div class='riga-costo'><span>" + (costoV.tipo==="soldi" ? "OPPURE SOLDI" : "OPPURE GEMME") + "</span><button class='btn-scuro' style='padding:7px 13px;' data-apri-valuta='"+cassa.id+"' "+(puoValuta?"":"disabled")+">" + (costoV.tipo==="soldi" ? soldi(costoV.importo) : "◆ "+costoV.importo) + "</button></div>" +
    "</div>";
  }
  html += "</div>";
  html += "<div class='testo-debole' style='margin-top:10px;'>Le casse sono a estrazione casuale: le probabilità complete sono su ogni cassa (tasto i). Le copie duplicate delle carte aumentano i bonus con rendimento decrescente.</div>";
  $("#pannelloCasse").innerHTML = html;
  const bn = $("#btnNegozioGemme"); if(bn) bn.addEventListener("click", apriNegozio);
  const br = $("#btnRegalo"); if(br) br.addEventListener("click", () => {
    if(!regaloPronto()) return;
    S.regaloGratuitoTs = Date.now();
    applicaRicompense({gemme:16, chiaveGrigia:1});
    salva(); mostraToast("Regalo giornaliero: ◆ +16 · 🔑 +1");
    renderizzaCasse(); aggiornaIntestazione(); aggiornaBarraObiettivi();
  });
  const bcg = $("#btnCassaGratuita"); if(bcg) bcg.addEventListener("click", () => {
    if(!cassaGratuitaPronta()) return;
    S.cassaGratuitaTs = Date.now() + 10*60*1000;
    apriCassa("base", "gratuita");
  });
  const bce = $("#btnCassaExtra"); if(bce) bce.addEventListener("click", () => {
    controllaGiorno();
    if((S.cassaExtra.usate||0) >= 3){ mostraToast("Casse extra esaurite oggi: tornano domani."); return; }
    simulaVideo(() => {
      controllaGiorno();
      S.cassaExtra.usate = (S.cassaExtra.usate||0) + 1;
      apriCassa("base", "extra");
    });
  });
  $$("#pannelloCasse [data-apri-chiave]").forEach(b => b.addEventListener("click", () => apriCassa(b.dataset.apriChiave, "chiave")));
  $$("#pannelloCasse [data-apri-valuta]").forEach(b => b.addEventListener("click", () => apriCassa(b.dataset.apriValuta, "valuta")));
  $$("#pannelloCasse [data-info-cassa]").forEach(b => b.addEventListener("click", () => {
    const cassa = CASSE.find(c => c.id === b.dataset.infoCassa);
    const righe = RARITA.map(r => "<div class='riga-classifica'><span style='color:"+r.colore+"'>"+r.nome+"</span><span>"+dec1(cassa.probabilita[r.id]||0)+"%</span></div>").join("");
    apriModale("<h2>" + cassa.icona + " Cassa " + cassa.nome + "</h2><div class='testo'>" + escapeHtml(cassa.descrizione) + "</div>" +
      "<div class='sezione-titolo'>Probabilità per carta</div>" + righe +
      "<div class='testo' style='margin-top:8px;'>Ogni apertura estrae " + cassa.cartePerApertura + " carte diverse o duplicate.</div>" +
      "<button class='btn-verde' id='btnChiudiModale' style='width:100%;'>HO CAPITO</button>");
  }));
}
function simulaVideo(dopo){
  apriModale("<h2>▶ Video ricompensa</h2><div class='testo'>Simulazione del video pubblicitario (nessuna pubblicità reale in questa replica): la ricompensa arriva tra pochi secondi...</div>" +
    "<div class='barra-sottile verde' style='height:14px;'><i id='barraVideo' style='width:0%'></i></div>" +
    "<div class='testo' style='text-align:center; margin-top:8px;' id='testoVideo'>Preparazione...</div>");
  let p = 0;
  const intervallo = setInterval(() => {
    p += 4;
    const barra = $("#barraVideo"), testo = $("#testoVideo");
    if(!barra){ clearInterval(intervallo); return; }
    barra.style.width = Math.min(100, p) + "%";
    testo.textContent = "Ricompensa in arrivo tra " + Math.max(0, Math.ceil((100-p)/33)) + " s";
    if(p >= 100){
      clearInterval(intervallo);
      chiudiModale();
      dopo();
    }
  }, 120);
}
function tiraRarita(prob){
  const voci = RARITA.map(r => ({id:r.id, p: prob[r.id] || 0}));
  const tot = voci.reduce((s,v) => s+v.p, 0);
  let x = Math.random()*tot;
  for(const v of voci){ if((x -= v.p) <= 0) return v.id; }
  return "comune";
}
function apriCassa(idCassa, metodo){
  const cassa = CASSE.find(c => c.id === idCassa);
  const costoV = costoCassaValuta(cassa);
  if(metodo === "chiave"){
    if(S.chiavi[cassa.chiave] < cassa.costoChiave){ mostraToast("Ti mancano le chiavi per questa cassa."); return; }
    S.chiavi[cassa.chiave] -= cassa.costoChiave;
  } else if(metodo === "valuta"){
    if(costoV.tipo === "soldi"){
      if(S.soldi < costoV.importo){ mostraToast("Fondi insufficienti."); return; }
      S.soldi -= costoV.importo;
    } else {
      if(S.gemme < costoV.importo){ mostraToast("Gettoni insufficienti."); return; }
      S.gemme -= costoV.importo;
    }
  }
  /* contatori garanzia */
  const cnt = S.contatoriCassa;
  let raritaForzataMin = null;
  if(idCassa === "base"){
    cnt.base++;
    if(cnt.base >= 10) raritaForzataMin = "epica";
  }
  if(idCassa === "premium"){
    cnt.premiumEpica++; cnt.premiumLeggendaria++;
    if(cnt.premiumLeggendaria >= 20) raritaForzataMin = "leggendaria";
    else if(cnt.premiumEpica >= 10) raritaForzataMin = "epica";
  }
  if(idCassa === "suprema"){
    cnt.suprema++;
    if(cnt.suprema >= 25) raritaForzataMin = "mitica";
  }
  const indiceRarita = (rid) => RARITA.findIndex(r => r.id === rid);
  const trovate = [];
  for(let k = 0; k < cassa.cartePerApertura; k++){
    let rarita;
    if(raritaForzataMin && k === cassa.cartePerApertura - 1){
      const minIdx = indiceRarita(raritaForzataMin);
      const probRidotta = {};
      let tot = 0;
      for(const r of RARITA){ if(indiceRarita(r.id) >= minIdx){ probRidotta[r.id] = cassa.probabilita[r.id]||0; tot += probRidotta[r.id]; } }
      let x = Math.random()*tot;
      rarita = raritaForzataMin;
      for(const r of RARITA){ if(probRidotta[r.id]){ x -= probRidotta[r.id]; if(x <= 0){ rarita = r.id; break; } } }
    } else {
      rarita = tiraRarita(cassa.probabilita);
    }
    const pool = CARTE.filter(c => c.rarita === rarita);
    const cartaEstratta = scegli(pool);
    S.carte[cartaEstratta.id] = (S.carte[cartaEstratta.id] || 0) + 1;
    trovate.push({carta:cartaEstratta, rarita: RARITA.find(r=>r.id===rarita)});
  }
  /* reset contatori in base a ciò che è uscito */
  const ha = (rid) => trovate.some(t => indiceRarita(t.rarita.id) >= indiceRarita(rid));
  if(idCassa === "base" && ha("epica")) cnt.base = 0;
  if(idCassa === "premium"){
    if(ha("epica")) cnt.premiumEpica = 0;
    if(ha("leggendaria")){ cnt.premiumLeggendaria = 0; cnt.premiumEpica = 0; }
    if(raritaForzataMin === "leggendaria") cnt.premiumLeggendaria = 0;
  }
  if(idCassa === "suprema" && ha("mitica")) cnt.suprema = 0;
  S.statistiche.casseAperte++;
  aggiungiObiettivo("casse", 1);
  aggiungiEsperienzaPass(5);
  salva();
  const carteHtml = trovate.map(t =>
    "<div class='risultato-carta' style='--rarita:"+t.rarita.colore+"'><div class='icona-carta'>"+t.carta.icona+"</div>" +
    "<div class='nome'>"+escapeHtml(t.carta.nome)+"</div>" +
    "<div style='color:"+t.rarita.colore+"; font-weight:900; font-size:11px;'>"+t.rarita.nome.toUpperCase()+"</div>" +
    "<div class='effetto'>+"+dec1(t.carta.valore*100)+"% "+t.carta.effettoNome.toLowerCase()+"</div></div>"
  ).join("");
  apriModale("<h2>🧰 Cassa " + cassa.nome + " aperta</h2><div class='risultato-carte'>" + carteHtml + "</div>" +
    "<div class='testo'>Le carte aggiungono bonus permanenti: potenza attuale +" + dec1(bonusCarte("potenza")*100) + "%, efficienza +" + dec1(bonusCarte("efficienza")*100) + "%, reddito +" + dec1(bonusCarte("reddito")*100) + "%.</div>" +
    "<button class='btn-verde' id='btnChiudiModale' style='width:100%;'>RITIRA LE CARTE</button>");
  renderizzaCasse(); aggiornaIntestazione();
}
function renderizzaCarte(){
  const filtri = "<button class='filtro-rarita "+(filtroCarta==="tutte"?"attivo":"")+"' data-filtro='tutte' style='--rarita:#a9c6d8'>Tutte (56)</button>" +
    RARITA.map(r => "<button class='filtro-rarita "+(filtroCarta===r.id?"attivo":"")+"' data-filtro='"+r.id+"' style='--rarita:"+r.colore+"'>"+r.nome+"</button>").join("");
  const lista = CARTE.filter(c => filtroCarta === "tutte" || c.rarita === filtroCarta);
  const possedute = Object.keys(S.carte).filter(k => S.carte[k] > 0).length;
  $("#pannelloCarte").innerHTML =
    "<div class='pannello'><div class='pannello-titolo'>La tua collezione — " + possedute + "/56 carte</div>" +
    "<span class='pillola-bonus'>⚡ Potenza +" + dec1(bonusCarte("potenza")*100) + "%</span>" +
    "<span class='pillola-bonus'>🍃 Efficienza +" + dec1(bonusCarte("efficienza")*100) + "%</span>" +
    "<span class='pillola-bonus'>€ Reddito +" + dec1(bonusCarte("reddito")*100) + "%</span>" +
    "<div class='testo-debole' style='margin-top:4px;'>Ogni copia oltre la prima vale il 30% in più del bonus base. Apri le casse per completare la raccolta.</div></div>" +
    "<div class='filtri-rarita'>" + filtri + "</div>" +
    "<div class='griglia-carte'>" + lista.map(c => {
      const n = S.carte[c.id] || 0;
      const r = RARITA.find(x => x.id === c.rarita);
      return "<div class='carta-carta "+(n?"":"non-posseduta")+"' style='--rarita:"+r.colore+"'>" +
        "<div class='icona-carta'>"+c.icona+"</div>" +
        "<div class='nome-carta'>"+escapeHtml(c.nome)+"</div>" +
        "<div class='desc-carta'>+"+dec1(c.valore*100)+"% "+c.effettoNome.toLowerCase()+"<br>"+r.nome+"</div>" +
        "<div class='possesso'>"+(n ? "×" + n : "NON POSSEDUTA")+"</div></div>";
    }).join("") + "</div>";
  $$("#pannelloCarte [data-filtro]").forEach(b => b.addEventListener("click", () => { filtroCarta = b.dataset.filtro; renderizzaCarte(); }));
}
function apriNegozio(){
  apriModale("<h2>◆ Gettoni e chiavi</h2>" +
    "<div class='testo'>In questa replica non ci sono pagamenti reali: i pacchetti qui sotto sono <b>simulazioni</b> per provare banchi e casse. (Nella versione originale i gettoni si comprano con denaro vero.)</div>" +
    "<div class='riga-obiettivo'><div class='icona-obiettivo'>◆</div><div class='testi'><div class='nome-obiettivo'>500 gettoni — simulazione</div><div class='premi'>Per banchi di ricerca e casse speciali</div></div><button class='btn-riscatta' id='btnSimulaGemme'>OTTIENI</button></div>" +
    "<div class='riga-obiettivo'><div class='icona-obiettivo'>🔑</div><div class='testi'><div class='nome-obiettivo'>Chiavi (1 viola + 1 oro) — simulazione</div><div class='premi'>Per Premium e Suprema</div></div><button class='btn-riscatta' id='btnSimulaChiavi'>OTTIENI</button></div>" +
    "<button class='btn-scuro' id='btnChiudiModale' style='width:100%;'>CHIUDI</button>");
  const bg = $("#btnSimulaGemme"); if(bg) bg.addEventListener("click", () => { S.gemme += 500; salva(); mostraToast("Simulazione: +500 gettoni ◆"); aggiornaIntestazione(); renderizzaCasse(); });
  const bc = $("#btnSimulaChiavi"); if(bc) bc.addEventListener("click", () => { S.chiavi.viola++; S.chiavi.oro++; salva(); mostraToast("Simulazione: +1 chiave viola, +1 oro 🔑"); aggiornaIntestazione(); renderizzaCasse(); });
}

/* ---------- RICERCA (laboratorio) ---------- */
let ramoSelezionato = "accensione";
function costoRicerca(r){
  const calc = calcolaMotore(S.motoreCorrente);
  const sconto = effettoRicerca("costoRicerca");
  return Math.max(5, Math.round(calc.reddito * r.costo * 8 * (1 - sconto)));
}
function tempoRicerca(r){
  const sconto = effettoRicerca("tempoRicerca");
  return Math.max(30, Math.round(r.tempo * (1 - sconto)));
}
function bancoLibero(){
  for(let k = 0; k < S.banchiSbloccati; k++){ if(!S.banchi[k]) return k; }
  return -1;
}
function controllaRicerche(){
  const ora = Date.now();
  let cambiato = false;
  for(let k = 0; k < 3; k++){
    const b = S.banchi[k];
    if(b && b.fineTs <= ora){
      const r = RICERCHE.find(x => x.id === b.progettoId);
      S.banchi[k] = null;
      if(r && !S.ricercaCompletata.includes(r.id)){
        S.ricercaCompletata.push(r.id);
        mostraToast("Ricerca completata: " + r.nome + " ✓");
        if(r.effetto && r.effetto.sblocca === "anticipo") setTimeout(() => mostraToast("Sbloccata la regolazione dell'anticipo al banco!"), 1200);
        if(r.effetto && r.effetto.sblocca === "fasatura") setTimeout(() => mostraToast("Sbloccata la regolazione della fasatura al banco!"), 1200);
        aggiungiEsperienzaPass(10);
      }
      cambiato = true;
    }
  }
  if(cambiato){
    salva();
    renderizzaRicerca();
    renderizzaRegolazione();
  }
}
function renderizzaRicerca(){
  controllaRicerche();
  const scontoTempo = Math.round(effettoRicerca("tempoRicerca")*100);
  const scontoCosto = Math.round(effettoRicerca("costoRicerca")*100);
  /* banchi */
  let banchiHtml = "";
  for(let k = 0; k < 3; k++){
    const sbloccato = k < S.banchiSbloccati;
    const b = S.banchi[k];
    let interno = "";
    if(!sbloccato){
      if(k === 1){
        const prezzo = 2500;
        if(S.prestigio < 1) interno = "<div style='font-size:20px;'>🔒</div><div class='sotto-banco'>◆ " + formattaIntero(prezzo) + "<br>Si apre con la ricostruzione Mk II</div>";
        else interno = "<div class='sotto-banco'>◆ " + formattaIntero(prezzo) + "</div><button class='btn-viola' style='padding:7px 11px; font-size:12px;' data-compera-banco='1' " + (S.gemme>=prezzo?"":"disabled") + ">SBLOCCA</button>";
      } else {
        interno = "<div style='font-size:20px;'>🔒</div><div class='sotto-banco'>◆ " + formattaIntero(6000) + "<br>dopo il banco 2</div>";
      }
      if(k === 2 && S.banchiSbloccati >= 2){
        const prezzo = 6000;
        interno = "<div class='sotto-banco'>◆ " + formattaIntero(prezzo) + "</div><button class='btn-viola' style='padding:7px 11px; font-size:12px;' data-compera-banco='2' " + (S.gemme>=prezzo?"":"disabled") + ">SBLOCCA</button>";
      }
      banchiHtml += "<div class='banco'><div class='etichetta-banco'>BANCO " + (k+1) + "</div>" + interno + "</div>";
    } else if(!b){
      banchiHtml += "<div class='banco'><div class='etichetta-banco'>BANCO " + (k+1) + "</div><div class='piu-circolo'>+</div><div class='vuoto'>BANCO LIBERO</div><div class='sotto-banco'>scegli un progetto qui sotto</div></div>";
    } else {
      const r = RICERCHE.find(x => x.id === b.progettoId);
      const rimasti = Math.max(0, (b.fineTs - Date.now())/1000);
      const progresso = clamp(1 - rimasti/Math.max(1,b.durataSec), 0, 1);
      banchiHtml += "<div class='banco occupato'><div class='etichetta-banco'>BANCO " + (k+1) + "</div><div class='nome-progetto'>" + escapeHtml(r ? r.nome : "") + "</div>" +
        "<div class='barra-tempo'><i style='width:"+(progresso*100)+"%' data-barra-banco='"+k+"'></i></div>" +
        "<div class='sotto-banco' data-resta-banco='"+k+"'>⏱ " + durataBreve(rimasti) + "</div></div>";
    }
  }
  const ramiHtml = RAMI.map(r => {
    const progetti = RICERCHE.filter(x => x.ramo === r.id);
    const pronto = progetti.some(x => !S.ricercaCompletata.includes(x.id) && (!x.req || S.ricercaCompletata.includes(x.req)) && !S.banchi.some(b => b && b.progettoId === x.id));
    const attivi = progetti.some(x => S.banchi.some(b => b && b.progettoId === x.id));
    return "<button class='ramo "+(ramoSelezionato===r.id?"attivo":"")+(pronto?" ha-pronto":"")+"' data-ramo='"+r.id+"'><i class='pallino-ramo'></i>" + r.nome + "</button>";
  }).join("");
  const ramo = RAMI.find(r => r.id === ramoSelezionato);
  const progettiVisibili = RICERCHE.filter(x => x.ramo === ramoSelezionato);
  const libero = bancoLibero();
  let prossimoAssegnato = false;
  const progettiHtml = progettiVisibili.map(r => {
    const completato = S.ricercaCompletata.includes(r.id);
    const inCorso = S.banchi.some(b => b && b.progettoId === r.id);
    const reqFatta = !r.req || S.ricercaCompletata.includes(r.req);
    const reqNome = r.req ? (RICERCHE.find(x => x.id === r.req) || {}).nome : "";
    const costo = costoRicerca(r);
    const puoIniziare = !completato && !inCorso && reqFatta && libero >= 0 && S.soldi >= costo;
    let classe = "", azione = "";
    let tag = "";
    if(completato){ classe = "completato"; tag = "<span class='tag' style='background:#0b3325; color:var(--verde); border-color:#1f7a55;'>COMPLETATO ✓</span>"; }
    else if(inCorso){
      classe = "pronto";
      const b = S.banchi.find(x => x && x.progettoId === r.id);
      azione = "<div class='meta'><div><div class='costo' style='color:var(--azzurro);'>IN CORSO</div><div class='durata'>⏱ " + durataBreve(Math.max(0,(b.fineTs-Date.now())/1000)) + " rimasti (anche a gioco chiuso)</div></div></div>";
    } else if(!reqFatta){
      classe = "bloccato";
      azione = "<div class='requisito'>🔒 Richiede <b style='color:#cfe5f2;'>" + escapeHtml(reqNome) + "</b></div>";
    } else {
      classe = "pronto";
      if(!prossimoAssegnato){ tag = "<span class='tag tag-prossimo'>★ PROSSIMO</span>"; prossimoAssegnato = true; }
      azione = "<div class='meta'><div><div class='costo'>" + soldi(costo) + "</div><div class='durata'>⏱ " + durataBreve(tempoRicerca(r)) + "</div></div>" +
        "<button class='btn-verde' data-avvia-ricerca='"+r.id+"' " + (puoIniziare ? "" : "disabled") + ">" + (libero < 0 ? "BANCHI PIENI" : "AVVIA") + "</button></div>";
    }
    return "<div class='progetto "+classe+"'><div class='testata'>" +
      (r.effetto && r.effetto.sblocca ? "<span class='tag'>◔ REGOLA</span>" : "") +
      "<span class='nome'>" + escapeHtml(r.nome) + "</span>" + tag + "</div>" +
      "<div class='desc'>" + escapeHtml(r.desc) + "</div>" + azione + "</div>";
  }).join("");
  $("#pannelloRicerca").innerHTML =
    "<div style='text-align:right; color:var(--azzurro); font-weight:900; letter-spacing:.06em; margin-bottom:5px;'>" + S.ricercaCompletata.length + "/26 RICERCHE COMPLETATE</div>" +
    "<div class='testo-debole' style='margin-bottom:9px;'>Paga il costo in contanti, poi aspetta il timer: continua anche a gioco chiuso. Le ricerche restano valide a ogni ricostruzione della scala.</div>" +
    (scontoTempo || scontoCosto ? "<div style='margin-bottom:9px;'>" +
      (scontoTempo ? "<span class='pillola-bonus'>-" + scontoTempo + "% tempi di ricerca</span>" : "") +
      (scontoCosto ? "<span class='pillola-bonus'>-" + scontoCosto + "% costi di ricerca</span>" : "") + "</div>" : "") +
    "<div class='riga-banchi'>" + banchiHtml + "</div>" +
    "<div class='griglia-rami'>" + ramiHtml + "</div>" +
    "<div class='testo-debole' style='margin-bottom:10px;'>" + escapeHtml(ramo.desc) + "</div>" +
    "<div class='catena-progetti'>" + progettiHtml + "</div>";
  $$("#pannelloRicerca [data-ramo]").forEach(b => b.addEventListener("click", () => { ramoSelezionato = b.dataset.ramo; renderizzaRicerca(); }));
  $$("#pannelloRicerca [data-avvia-ricerca]").forEach(b => b.addEventListener("click", () => avviaRicerca(b.dataset.avviaRicerca)));
  $$("#pannelloRicerca [data-compera-banco]").forEach(b => b.addEventListener("click", () => {
    const quale = parseInt(b.dataset.comperaBanco, 10);
    const prezzo = quale === 1 ? 2500 : 6000;
    if(S.gemme < prezzo){ mostraToast("Gettoni insufficienti per questo banco."); return; }
    S.gemme -= prezzo;
    S.banchiSbloccati = quale + 1;
    salva();
    mostraToast("Banco " + (quale+1) + " sbloccato! Ora puoi seguire più ricerche insieme.");
    renderizzaRicerca(); aggiornaIntestazione();
  }));
}
function avviaRicerca(id){
  const r = RICERCHE.find(x => x.id === id);
  if(!r) return;
  const libero = bancoLibero();
  if(libero < 0){ mostraToast("Nessun banco libero: aspetta la fine di una ricerca."); return; }
  const costo = costoRicerca(r);
  if(S.soldi < costo){ mostraToast("Fondi insufficienti: " + soldi(costo) + " necessari."); return; }
  S.soldi -= costo;
  const durata = tempoRicerca(r);
  S.banchi[libero] = {progettoId:id, inizioTs:Date.now(), fineTs:Date.now() + durata*1000, durataSec:durata};
  salva();
  mostraToast("Ricerca avviata: " + r.nome + " (banco " + (libero+1) + ")");
  renderizzaRicerca(); aggiornaIntestazione();
}
function aggiornaTimerBanchi(){
  for(let k = 0; k < 3; k++){
    const el = document.querySelector("[data-resta-banco='"+k+"']");
    const barra = document.querySelector("[data-barra-banco='"+k+"']");
    const b = S.banchi[k];
    if(el && b){
      const rimasti = Math.max(0, (b.fineTs - Date.now())/1000);
      el.textContent = "⏱ " + durataBreve(rimasti);
      if(barra) barra.style.width = (clamp(1 - rimasti/Math.max(1,b.durataSec),0,1)*100) + "%";
    }
  }
  controllaRicerche();
}

/* ---------- COLLEZIONE (garage) ---------- */
function renderizzaCollezione(){
  const certificati = S.certificati.filter(Boolean).length;
  const stelleTot = S.stelle.reduce((s,v) => s+(v||0), 0);
  let html = "<div class='pannello'><div class='pannello-titolo'>Scala dei motori — " + certificati + "/24 certificati</div>" +
    "<span class='pillola-bonus'>★ " + stelleTot + " stelle</span>" +
    "<span class='pillola-bonus'>Mk " + numeroRomano(S.prestigio+1) + "</span>" +
    "<span class='pillola-bonus'>🏆 " + formattaIntero(S.trofei) + " trofei</span>" +
    "<div class='testo-debole'>Ogni motore va certificato superando entrambi gli obiettivi al limite di giri. Completata la scala, puoi ricostruirla come Mk II, Mk III... conservando carte, ricerche e lega.</div></div>";
  html += "<div class='linea-tempo'>";
  for(let i = 0; i < 24; i++){
    const def = defMotore(i);
    const fatto = !!S.certificati[i];
    const corrente = i === S.motoreCorrente;
    const futuro = !fatto && !corrente;
    const st = S.stelle[i] || 0;
    const iconaMotore = def.disp === "radiale" ? "✳" : def.disp === "V" || def.disp === "W" ? "🔩" : "⚙";
    let interno = "";
    if(corrente){
      const calc = calcolaMotore(i);
      const compCollo = calc.comps.find(c => c.id === calc.colloCompId);
      interno =
        "<div class='meta-motore'><span><span class='tag-ora'>ORA</span></span><span>" + def.cc.toLocaleString("it-IT") + " cc · " + " " + testoCilindri(def.cyl) + " · " + def.tempi + " tempi</span></div>" +
        "<div class='nome-motore-carta'>" + escapeHtml(def.nome) + "</div>" +
        "<div class='barra-collezione'><div class='riga'><span>POTENZA</span><b>" + formattaCv(calc.cv) + " / " + formattaCv(def.obCv) + " CV</b></div><div class='barra-sottile'><i style='width:"+clamp(calc.rapportoCv*100,0,100)+"%'></i></div></div>" +
        "<div class='barra-collezione'><div class='riga'><span>EFFICIENZA</span><b class='verde-t'>" + dec1(calc.eff) + " / " + dec1(def.obEff) + "%</b></div><div class='barra-sottile verde'><i style='width:"+clamp(calc.rapportoEff*100,0,100)+"%'></i></div></div>" +
        "<div class='suggerimento-collo'>" + (calc.battito ? "Battito in testa: riduci l'anticipo o migliora il raffreddamento." :
          calc.mancatePct > 8 ? "Mancate accensioni " + Math.round(calc.mancatePct) + "%: migliora " + (compCollo?compCollo.nome.toLowerCase():"le candele") + " per una scintilla più pulita." :
          escapeHtml(ETICHETTE_COLLO[calc.colloTipo] || "") + " Consigliato: " + (compCollo ? escapeHtml(compCollo.nome.toLowerCase()) : "")) + "</div>" +
        "<button class='btn-costruisci-prossimo " + (calc.certificabile || fatto ? "pronto":"") + "' id='btnAzioneCollezione'" + ((calc.certificabile || fatto) ? "" : " disabled") + ">" +
          (fatto ? (i >= 23 ? "RICOSTRUISCI LA SCALA" : "COSTRUISCI IL PROSSIMO MOTORE") : "CERTIFICA IL MOTORE") +
          "<span class='sotto'>" + (fatto ? (i >= 23 ? "tutti i motori completati" : escapeHtml(defMotore(i+1).nome) + " ti aspetta") : (calc.certificabile ? "entrambi gli obiettivi superati ✓" : "supera entrambi gli obiettivi al limite di giri")) + "</span></button>";
    } else if(fatto){
      interno =
        "<div class='meta-motore'><span>#" + (i+1) + " · " + def.cc.toLocaleString("it-IT") + " cc · " + testoCilindri(def.cyl) + "</span><span style='color:var(--ambra); letter-spacing:2px;'>" + "★".repeat(st) + "</span></div>" +
        "<div class='nome-motore-carta'>" + escapeHtml(def.nome) + "</div>" +
        "<div class='certificato-testo'>✓ Certificato · obiettivi " + formattaCv(def.obCv) + " CV e " + dec1(def.obEff) + "% superati</div>";
    } else {
      const eProssimo = i === S.motoreCorrente + 1;
      interno =
        "<div class='meta-motore'><span>" + (eProssimo ? "<span class='tag-prossimo-motore'>IL PROSSIMO</span>" : "") + "</span><span>#" + (i+1) + "</span></div>" +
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
  if(btnAz) btnAz.addEventListener("click", () => {
    if(S.certificati[S.motoreCorrente]) costruisciProssimo();
    else certificaMotore();
  });
  const bz = $("#btnAzzera");
  if(bz) bz.addEventListener("click", () => {
    apriModale("<h2>Azzera il salvataggio?</h2><div class='testo'>Tutti i progressi (motori, carte, ricerche, gettoni) verranno cancellati.</div>" +
      "<div class='riga-bottoni'><button class='btn-scuro' id='btnAnnullaAzzera'>ANNULLA</button><button class='btn-verde' id='btnConfermaAzzera'>AZZERA TUTTO</button></div>");
    $("#btnAnnullaAzzera").addEventListener("click", chiudiModale);
    $("#btnConfermaAzzera").addEventListener("click", () => {
      try { localStorage.removeItem(PREFISSO); } catch(e){}
      location.reload();
    });
  });
}

/* ---------- BANCO: gara ---------- */
let garaRivale = null;
let garaStato = null;
function aggiornaTentativi(){
  const ora = Date.now();
  const trascorsi = Math.floor((ora - S.tentativi.aggiornato)/1000);
  if(trascorsi >= 120 && S.tentativi.num < 5){
    const aggiungi = Math.min(5 - S.tentativi.num, Math.floor(trascorsi/120));
    S.tentativi.num += aggiungi;
    S.tentativi.aggiornato += aggiungi*120*1000;
    if(S.tentativi.num >= 5) S.tentativi.aggiornato = ora;
    salvaTraUnPo();
  }
}
function generaRivale(){
  const idx = clamp(S.lega.indice*3 + (S.lega.stadio-1), 0, 23);
  const r = RIVALI[clamp(Math.floor(idx/2), 0, RIVALI.length-1)];
  const defR = MOTORI[idx];
  const punteggio = Math.max(1.2, defR.obCv * (0.30 + 0.10*S.lega.stadio) * randomTra(0.9, 1.08));
  return {indice:idx, nome:r.nome, tipo:r.tipo, frase:scegli(r.frasi), punteggio};
}
function renderizzaGara(){
  aggiornaTentativi();
  if(!garaRivale) garaRivale = generaRivale();
  const calc = calcolaMotore(S.motoreCorrente);
  const def = defMotore(S.motoreCorrente);
  const punteggio = calc.punteggioBanco;
  const probabilita = clamp(punteggio/(punteggio + garaRivale.punteggio)*100, 2, 98);
  const etichettaEsito = probabilita >= 85 ? "VITTORIA CERTA" : probabilita >= 60 ? "FAVORITO" : probabilita >= 40 ? "EQUILIBRATA" : "SFAVORITO";
  const puntiStadio = Array.from({length:5}, (_,k) => {
    if(k === 4) return "<span class='punto-stadio boss' title='Sfida finale di lega'>◆</span>";
    return "<span class='punto-stadio "+(k < S.lega.stadio-1 ? "fatto":"")+"'></span>";
  }).join("");
  const biglietti = "🎟".repeat(S.tentativi.num) + "🎟".repeat(5-S.tentativi.num).replace(/🎟/g, "·");
  const sicuro = probabilita >= 85;
  $("#pannelloGara").innerHTML =
    "<div class='pannello carta-lega'>" +
      "<div class='scudo-lega'>" + (S.lega.indice+1) + "</div>" +
      "<div class='dettaglio-lega'><div class='nome-lega'>" + escapeHtml(LEGHE[clamp(S.lega.indice,0,LEGHE.length-1)]) + " · Lega</div>" +
      "<div class='riga-stadio'><span class='stadio-label'>STADIO</span><span class='stadio-num'>" + S.lega.stadio + "</span>" +
      "<span class='punti-stadio'>" + puntiStadio + "<span style='margin-left:4px;'>" + (S.lega.stadio >= 5 ? "SFIDA FINALE" : "FINALE tra " + (5-S.lega.stadio)) + "</span></span></div></div>" +
      "<div><div class='casella-reddito'><b>+" + Math.round((S.lega.indice*5 + (S.lega.stadio-1))*100)/100 *100/100 + "%</b><span>REDDITO</span></div>" +
      "<button class='btn-classifiche' id='btnClassifiche'>🏅 CLASSIFICHE</button></div>" +
    "</div>" +
    "<div class='pannello carta-vs'>" +
      "<div class='griglia-vs'>" +
        "<div class='lato-vs'><div class='miniatura-vs'>" + (def.disp==="radiale" ? "✳" : "⚙") + "</div><span class='tag-lato'>TU</span>" +
          "<div class='punteggio-vs' style='color:var(--azzurro);'>⚡" + formattaIntero(punteggio) + "</div><div class='unita-punteggio'>PUNTEGGIO AL BANCO</div>" +
          "<div class='nome-avversario'>" + escapeHtml(def.nome) + "</div><div class='tipo-avversario'>" + formattaCv(calc.cv) + " CV · " + dec1(calc.eff) + "%</div></div>" +
        "<div class='cerchio-vs'>VS</div>" +
        "<div class='lato-vs rivale'><div class='miniatura-vs'>" + (MOTORI[garaRivale.indice].disp==="radiale" ? "✳" : "🔩") + "</div><span class='tag-lato'>RIVALE</span>" +
          "<div class='punteggio-vs' style='color:var(--rosso);'>⚡" + dec1(garaRivale.punteggio) + "</div><div class='unita-punteggio'>PUNTEGGIO AL BANCO</div>" +
          "<div class='nome-avversario'>" + escapeHtml(garaRivale.nome) + "</div><div class='tipo-avversario'>" + escapeHtml(garaRivale.tipo) + "</div></div>" +
      "</div>" +
      "<div class='fumetto'>“" + escapeHtml(garaRivale.frase) + "”</div>" +
      "<canvas class='grafico-gara' id='graficoGara' width='720' height='168'></canvas>" +
      "<div class='riga-probabilita'><span>CHANCE DI VITTORIA</span><div class='barra-probabilita-gara'><i style='width:"+probabilita+"%'></i></div><span class='esito-probabilita'>" + etichettaEsito + "</span></div>" +
      "<div class='testo-debole' style='margin-top:6px;'>Vince il punteggio più alto. Nella gara manuale cambia marcia nel momento giusto per guadagnare punti extra.</div>" +
    "</div>" +
    "<div id='areaInterazioneGara'>" +
      "<div class='riga-tentativi'><span class='tentativi'><span class='biglietti'>" + biglietti + "</span> Tentativi " + S.tentativi.num + "/5</span>" +
      "<button class='btn-scuro' id='btnRaddoppiaPremio' style='padding:8px 11px; font-size:12px;' " + (S.tentativi.num>0?"":"disabled") + ">PREMIO DOPPIO (guarda)</button></div>" +
      "<div class='riga-bottoni'>" +
        "<button class='btn-scuro' id='btnAvviaGara' " + (S.tentativi.num>0?"":"disabled") + ">🏁 SFIDA<span style='display:block; font-size:10.5px; font-weight:700;'>" + etichettaEsito + "</span></button>" +
        "<button class='btn-verde' id='btnAutoVinci' " + (sicuro && S.tentativi.num>0 ? "" : "disabled") + ">VITTORIA AUTOMATICA ×5<span style='display:block; font-size:10.5px;'>vince tutto lei</span></button>" +
      "</div>" +
      "<div id='esitoGara' style='margin-top:10px;'></div>" +
    "</div>";
  disegnaGraficoGara(punteggio, garaRivale.punteggio);
  const btnAvvia = $("#btnAvviaGara");
  if(btnAvvia) btnAvvia.addEventListener("click", avviaGara);
  const btnAuto = $("#btnAutoVinci");
  if(btnAuto) btnAuto.addEventListener("click", vittoriaAutomatica);
  const btnClass = $("#btnClassifiche");
  if(btnClass) btnClass.addEventListener("click", apriClassifiche);
  const btnDoppio = $("#btnRaddoppiaPremio");
  if(btnDoppio) btnDoppio.addEventListener("click", () => {
    simulaVideo(() => {
      const premio = Math.round(calcolaMotore(S.motoreCorrente).reddito * 8);
      S.soldi += premio;
      salva(); mostraToast("Premio raddoppio simulato: +" + soldi(premio));
      aggiornaIntestazione();
    });
  });
}
function disegnaGraficoGara(pTu, pRivale){
  const telaG = $("#graficoGara");
  if(!telaG) return;
  const c = telaG.getContext("2d");
  const W = telaG.width, H = telaG.height;
  c.clearRect(0,0,W,H);
  c.strokeStyle = "rgba(85,199,245,.14)"; c.lineWidth = 1;
  for(let x = 40; x < W-60; x += 54){ c.beginPath(); c.moveTo(x,10); c.lineTo(x,H-24); c.stroke(); }
  for(let y = 16; y < H-14; y += 30){ c.beginPath(); c.moveTo(16,y); c.lineTo(W-60,y); c.stroke(); }
  const maxP = Math.max(pTu, pRivale, 1);
  const yDi = (p) => H - 26 - (p/maxP)*(H-58);
  /* linea rivale */
  c.strokeStyle = "#ff5a5a"; c.lineWidth = 4; c.beginPath();
  c.moveTo(18, yDi(pRivale*0.96));
  c.quadraticCurveTo(W*0.5, yDi(pRivale*0.99), W-96, yDi(pRivale));
  c.stroke();
  /* linea tua */
  c.strokeStyle = "#55c7f5"; c.lineWidth = 4.5; c.beginPath();
  const yStart = Math.min(yDi(pTu*0.25), yDi(pRivale));
  c.moveTo(18, yStart);
  c.quadraticCurveTo(W*0.45, yDi(pTu*0.72), W-96, yDi(pTu));
  c.stroke();
  /* traguardo a scacchi */
  const xF = W-92;
  for(let r = 0; r < 4; r++) for(let col = 0; col < 2; col++){
    c.fillStyle = (r+col)%2 ? "#0b1e2e" : "#cfe5f2";
    c.fillRect(xF + col*11, 18 + r*22, 11, 22);
  }
  c.fillStyle = "#55c7f5"; c.font = "bold 25px Segoe UI"; c.fillText("TU " + formattaIntero(pTu), 18, 30);
  c.fillStyle = "#ff7b7b"; c.fillText("RIVALE " + dec1(pRivale), 170, 30);
}
function apriClassifiche(){
  const voci = [
    {nome:"TU (" + defMotore(S.motoreCorrente).nome + ")", punti: S.trofei, tu:true},
    {nome:"Teo · W16", punti: 42}, {nome:"Ada · Radiale-7", punti: 37},
    {nome:"Marco · V8 5.0", punti: 31}, {nome:"Silvia · Sei in linea", punti: 26},
    {nome:"Renato · Quattro in linea", punti: 19}, {nome:"Fabia · V-Twin", punti: 12}
  ].sort((a,b) => b.punti - a.punti);
  const righe = voci.map((v,idx) =>
    "<div class='riga-classifica' style='"+(v.tu?"color:var(--azzurro); font-weight:900;":"")+"'><span>" + (idx+1) + ". " + escapeHtml(v.nome) + "</span><span>🏆 " + formattaIntero(v.punti) + "</span></div>"
  ).join("");
  apriModale("<h2>🏅 Classifiche di lega</h2><div class='testo'>Scala le leghe vincendo al banco: ogni lega aumenta il reddito dell'officina del 5%. Da Esordienti a Leggenda.</div>" + righe +
    "<button class='btn-verde' id='btnChiudiModale' style='width:100%; margin-top:12px;'>CHIUDI</button>");
}
function consumaTentativo(){
  aggiornaTentativi();
  if(S.tentativi.num <= 0) return false;
  if(S.tentativi.num === 5) S.tentativi.aggiornato = Date.now();
  S.tentativi.num--;
  salvaTraUnPo();
  return true;
}
function avanzaLega(){
  if(S.lega.stadio >= 5){
    S.lega.stadio = 1;
    S.lega.indice = clamp(S.lega.indice + 1, 0, LEGHE.length-1);
    mostraToast("Promosso alla lega " + LEGHE[S.lega.indice] + "! Reddito aumentato.");
  } else {
    S.lega.stadio++;
  }
}
function assegnaPremioGara(vittoria, punteggioFinale){
  const calc = calcolaMotore(S.motoreCorrente);
  if(vittoria){
    const soldiPremio = Math.round(calc.reddito*6 + punteggioFinale*0.4);
    S.soldi += soldiPremio;
    S.trofei += 3;
    S.statistiche.gareVinte++;
    aggiungiObiettivo("gare", 1);
    aggiungiEsperienzaPass(8);
    avanzaLega();
    return {soldi:soldiPremio, trofei:3};
  }
  const soldiPremio = Math.round(calc.reddito*1.5);
  S.soldi += soldiPremio;
  aggiungiEsperienzaPass(3);
  return {soldi:soldiPremio, trofei:0};
}
function avviaGara(){
  if(garaStato) return;
  if(!consumaTentativo()){ mostraToast("Tentativi esauriti: se ne ricarica uno ogni 2 minuti."); return; }
  const calc = calcolaMotore(S.motoreCorrente);
  garaStato = {marcia:1, progresso:0, premuto:false, bonusTotale:0, punteggioBase:calc.punteggioBanco, esiti:[]};
  const area = $("#areaInterazioneGara");
  if(!area){ renderizzaGara(); return; }
  area.innerHTML =
    "<div class='pannello pannello-cambio'>" +
      "<div class='pannello-titolo'>Gara in corso — tieni premuto e molla al momento giusto</div>" +
      "<div class='gear-indicatore' id='gearIndicatore'>" + [1,2,3,4].map(m => "<i data-marcia='"+m+"'>"+m+"</i>").join("") + "</div>" +
      "<div class='barra-cambio'><div class='marcatore-cambio' id='marcatoreCambio'></div></div>" +
      "<div class='avviso-cambio' id='avvisoCambio'>TIENI PREMUTO IL PEDALE</div>" +
      "<div class='testo-debole'>Zona verde = cambio perfetto (+8%). Zona ambra = buono (+3%). Fuori giri = penalità.</div>" +
    "</div>" +
    "<button class='btn-accelera' id='btnPedaleGara'><span class='titolo-accelera'>TIENI PREMUTO PER ACCELERARE</span><span class='sotto-accelera'>rilascia per cambiare marcia</span></button>" +
    "<div id='esitoGara'></div>";
  aggiornaIndicatoreGara();
  const pedale = $("#btnPedaleGara");
  const premi = (e) => { e.preventDefault(); if(garaStato){ garaStato.premuto = true; AudioMotore.assicura(); pedale.classList.add("premuto"); } };
  const rilascia = (e) => {
    if(e) e.preventDefault();
    if(!garaStato) return;
    const cambio = garaStato.premuto;
    garaStato.premuto = false;
    pedale.classList.remove("premuto");
    if(cambio) cambioMarcia(false);
  };
  pedale.addEventListener("pointerdown", premi);
  pedale.addEventListener("pointerup", rilascia);
  pedale.addEventListener("pointercancel", rilascia);
  pedale.addEventListener("pointerleave", (e) => { if(garaStato && garaStato.premuto) rilascia(e); });
}
function aggiornaIndicatoreGara(){
  if(!garaStato) return;
  const marc = $("#marcatoreCambio"), avv = $("#avvisoCambio");
  if(marc) marc.style.left = clamp(garaStato.progresso, 0, 100) + "%";
  $$("#gearIndicatore i").forEach(el => {
    const m = parseInt(el.dataset.marcia, 10);
    el.className = m < garaStato.marcia ? "fatta" : m === garaStato.marcia ? "attiva" : "";
  });
  if(avv){
    const p = garaStato.progresso;
    if(!garaStato.premuto && p > 0){ avv.textContent = "TIENI PREMUTO PER RIPARTIRE"; avv.className = "avviso-cambio"; }
    else if(p >= 80 && p <= 94){ avv.textContent = "MOLLA ORA! ★"; avv.className = "avviso-cambio pronto"; }
    else if(p > 94){ avv.textContent = "TARDI! MOLLA SUBITO"; avv.className = "avviso-cambio tardi"; }
    else if(p >= 68){ avv.textContent = "QUASI... PREPARATI"; avv.className = "avviso-cambio"; }
    else { avv.textContent = "MARCA " + garaStato.marcia + " — TIENI PREMUTO"; avv.className = "avviso-cambio"; }
  }
}
function cambioMarcia(automatico){
  if(!garaStato) return;
  const p = garaStato.progresso;
  let bonus = 0, testo = "";
  if(automatico){ bonus = -0.06; testo = "Fuori giri!"; }
  else if(p >= 80 && p <= 94){ bonus = 0.08; testo = "Cambio perfetto! ★"; }
  else if(p >= 68 && p < 80){ bonus = 0.03; testo = "Buon cambio."; }
  else if(p > 94){ bonus = -0.03; testo = "Troppo tardi."; }
  else { bonus = -0.02; testo = "Cambio anticipato."; }
  garaStato.bonusTotale += bonus;
  garaStato.esiti.push(testo);
  mostraToast("Marcia " + garaStato.marcia + ": " + testo);
  if(garaStato.marcia >= 4){ fineGara(); return; }
  garaStato.marcia++;
  garaStato.progresso = 0;
  aggiornaIndicatoreGara();
}
function fineGara(){
  const stato = garaStato;
  garaStato = null;
  const punteggioFinale = Math.max(1, Math.round(stato.punteggioBase * (1 + stato.bonusTotale) * randomTra(0.97, 1.03)));
  const vittoria = punteggioFinale > garaRivale.punteggio;
  S.statistiche.gareGiocate++;
  const premio = assegnaPremioGara(vittoria, punteggioFinale);
  salva();
  const frase = vittoria ? "Vittoria! La frase del rivale: “Ci risentiamo alla prossima.”" : "Sconfitta: “Te l'avevo detto io...”";
  renderizzaGara();
  const esito = $("#esitoGara");
  if(esito){
    esito.innerHTML = "<div class='pannello' style='border-color:"+(vittoria?"#1f7a55":"#a8701f")+"'><div class='pannello-titolo' style='color:"+(vittoria?"var(--verde)":"var(--ambra)")+"'>" +
      (vittoria ? "✓ VITTORIA" : "✗ SCONFITTA") + "</div>" +
      "<div class='testo'>Punteggio finale <b>" + formattaIntero(punteggioFinale) + "</b> contro " + dec1(garaRivale.punteggio) + " di " + escapeHtml(garaRivale.nome) + ".<br>" +
      "Cambi: " + escapeHtml(stato.esiti.join(" ")) + "<br>" + frase + "<br><b>Premio: " + soldi(premio.soldi) + (premio.trofei ? " · 🏆 +" + premio.trofei : "") + "</b></div>" +
      "<button class='btn-verde' id='btnNuovaGara' style='width:100%; margin-top:8px;'>NUOVA SFIDA</button></div>";
    const bn = $("#btnNuovaGara");
    if(bn) bn.addEventListener("click", () => { garaRivale = generaRivale(); renderizzaGara(); });
  }
  aggiornaIntestazione();
  renderizzaBarraTentativi();
}
function renderizzaBarraTentativi(){ aggiornaTentativi(); }
function vittoriaAutomatica(){
  let vinte = 0, giocate = 0, guadagnoTotale = 0;
  while(giocate < 5 && S.tentativi.num > 0){
    consumaTentativo();
    const calc = calcolaMotore(S.motoreCorrente);
    const riv = generaRivale();
    const punteggio = Math.round(calc.punteggioBanco * randomTra(0.97, 1.03));
    const vittoria = punteggio > riv.punteggio;
    S.statistiche.gareGiocate++;
    const premio = assegnaPremioGara(vittoria, punteggio);
    guadagnoTotale += premio.soldi;
    if(vittoria) vinte++;
    giocate++;
  }
  garaRivale = generaRivale();
  salva();
  apriModale("<h2>🏁 Vittoria automatica ×5</h2>" +
    "<div class='testo'>Simulate " + giocate + " gare: <b>" + vinte + " vittorie</b>.<br>Premio totale: <b>" + soldi(guadagnoTotale) + "</b></div>" +
    "<button class='btn-verde' id='btnChiudiModale' style='width:100%;'>CONTINUA</button>");
  renderizzaGara(); aggiornaIntestazione();
}
function aggiornaGaraTick(dt){
  if(!garaStato || !garaStato.premuto) return;
  garaStato.progresso += dt * 46;
  if(garaStato.progresso >= 103){
    garaStato.premuto = false;
    const pedale = $("#btnPedaleGara"); if(pedale) pedale.classList.remove("premuto");
    cambioMarcia(true);
    aggiornaIndicatoreGara();
    return;
  }
  aggiornaIndicatoreGara();
  const def = defMotore(S.motoreCorrente);
  const norm = clamp(garaStato.progresso/100, 0, 1);
  AudioMotore.aggiorna(norm, def.giriMax*(0.25 + 0.7*norm), def, 1);
}

/* ---------- BANCO: regolazione ---------- */
const PARAM_REGOLAZIONE = {
  miscela:  {nome:"MISCELA", unita:":1", min:9, max:20, passo:0.2, mostra:v=>dec1(v), optP:12.8, sigP:2.3, optE:15.4, sigE:2.9},
  anticipo: {nome:"ANTICIPO DI ACCENSIONE", unita:"°", min:0, max:40, passo:1, mostra:v=>String(Math.round(v)), optP:27, sigP:9.5, optE:23, sigE:10, sblocco:"anticipo", ramo:"accensione", requisitoNome:"LUCE STROBOSCOPICA"},
  fasatura: {nome:"FASATURA DELLE CAMME", unita:"°", min:-12, max:12, passo:1, mostra:v=>(v>0?"+":"")+String(Math.round(v)), optP:5, sigP:7, optE:-2, sigE:8, sblocco:"fasatura", ramo:"distribuzione", requisitoNome:"UTENSILI DI FASATURA"}
};
function disegnaCurvaRegolazione(canvasId, chiave){
  const cv = document.getElementById(canvasId);
  if(!cv) return;
  const c = cv.getContext("2d");
  const W = cv.width, H = cv.height;
  const p = PARAM_REGOLAZIONE[chiave];
  const reg = regolazioneDi(S.motoreCorrente);
  const valore = reg[chiave];
  c.clearRect(0,0,W,H);
  c.strokeStyle = "rgba(85,199,245,.13)"; c.lineWidth = 1;
  for(let x = 50; x < W-30; x += 52){ c.beginPath(); c.moveTo(x,12); c.lineTo(x,H-30); c.stroke(); }
  for(let y = 20; y < H-20; y += 28){ c.beginPath(); c.moveTo(30,y); c.lineTo(W-24,y); c.stroke(); }
  const xDi = (v) => 34 + (v-p.min)/(p.max-p.min)*(W-84);
  /* banda verde centrale */
  const centroBanda = (p.optP + p.optE)/2;
  const largBanda = (p.max-p.min)*0.16;
  c.fillStyle = "rgba(46,232,154,.12)";
  c.fillRect(xDi(centroBanda-largBanda/2), 12, xDi(centroBanda+largBanda/2)-xDi(centroBanda-largBanda/2), H-42);
  const curva = (opt, sig, colore) => {
    c.strokeStyle = colore; c.lineWidth = 4; c.beginPath();
    for(let px = 34; px <= W-50; px += 3){
      const v = p.min + (px-34)/(W-84)*(p.max-p.min);
      const y = H-36 - gauss(v,opt,sig)*(H-64);
      if(px === 34) c.moveTo(px,y); else c.lineTo(px,y);
    }
    c.stroke();
  };
  curva(p.optP, p.sigP, "#55c7f5");
  curva(p.optE, p.sigE, "#2ee89a");
  const xVal = xDi(valore);
  c.strokeStyle = "rgba(207,229,242,.7)"; c.lineWidth = 2;
  c.beginPath(); c.moveTo(xVal, 12); c.lineTo(xVal, H-28); c.stroke();
  const yP = H-36 - gauss(valore,p.optP,p.sigP)*(H-64);
  const yE = H-36 - gauss(valore,p.optE,p.sigE)*(H-64);
  c.fillStyle = "#55c7f5"; c.beginPath(); c.arc(xVal,yP,7,0,Math.PI*2); c.fill();
  c.fillStyle = "#2ee89a"; c.beginPath(); c.arc(xVal,yE,7,0,Math.PI*2); c.fill();
  c.fillStyle = "#eaf6ff"; c.strokeStyle = "#55c7f5"; c.lineWidth = 4;
  c.beginPath(); c.arc(xVal, H-24, 13, 0, Math.PI*2); c.fill(); c.stroke();
}
function cartaRegolazioneHtml(chiave){
  const p = PARAM_REGOLAZIONE[chiave];
  const reg = regolazioneDi(S.motoreCorrente);
  const sbloccata = !p.sblocco || sbloccaValore(p.sblocco);
  if(!sbloccata){
    return "<div class='carta-regolazione bloccata' style='background:repeating-linear-gradient(-45deg, rgba(255,255,255,.015) 0 14px, transparent 14px 28px), var(--pannello);'>" +
      "<div class='testata-regolazione'><span class='nome-reg'>" + p.nome + "</span><span style='color:#7fa3b8;'>—</span></div>" +
      "<div class='riga-obiettivo' style='margin:0; background:transparent; border-style:dashed;'><div class='testi' style='font-size:13.5px;'>🔬 Ricerca <b style='color:var(--azzurro);'>" + p.requisitoNome + "</b> nel laboratorio per sbloccare questa regolazione.</div>" +
      "<button class='btn-sblocco' data-vai-ricerca='" + p.ramo + "'>RICERCA ▶</button></div></div>";
  }
  return "<div class='carta-regolazione'>" +
    "<div class='testata-regolazione'><span class='nome-reg'>" + p.nome + "</span>" +
    "<span class='avviso-parti' id='avviso_" + chiave + "'></span>" +
    "<span class='valore-reg' id='valore_" + chiave + "'>" + p.mostra(reg[chiave]) + "<small> " + p.unita + "</small></span></div>" +
    "<canvas class='grafico-regolazione' id='curva_" + chiave + "' width='720' height='264'></canvas>" +
    "<div class='riga-scivolo'><button class='btn-passo' data-passo='" + chiave + ":-1'>−</button>" +
    "<input type='range' class='scivolo' id='scivolo_" + chiave + "' min='" + p.min + "' max='" + p.max + "' step='" + p.passo + "' value='" + reg[chiave] + "'>" +
    "<button class='btn-passo' data-passo='" + chiave + ":1'>+</button></div>" +
    "<div class='scala-reg'><span>" + p.mostra(p.min) + p.unita + "</span><span>banda ottima al centro</span><span>" + p.mostra(p.max) + p.unita + "</span></div></div>";
}
function renderizzaRegolazione(){
  const i = S.motoreCorrente;
  const def = defMotore(i);
  const calc = calcolaMotore(i);
  const pann = $("#pannelloRegolazione");
  if(!pann) return;
  pann.innerHTML =
    "<div class='pannello'>" +
      "<div class='pannello-titolo'>Obiettivi al banco · al limite di giri <span class='pillola-battito " + (calc.battito ? "attivo":"") + "' id='pillBattito'><i></i>BATTITO" + (calc.battito ? " IN TESTA!" : "") + "</span></div>" +
      "<div class='riga-obiettivi'>" +
        "<div class='obiettivo-banco'><div class='etichetta'><span class='cerchio-obiettivo " + (calc.rapportoCv>=1?"raggiunto":"") + "' id='cerchioPotenza'>" + (calc.rapportoCv>=1?"✓":"") + "</span>POTENZA</div>" +
          "<div class='valori'><b id='valPotenza'>" + formattaCv(calc.cv) + "</b> <span>/ " + formattaCv(def.obCv) + " CV</span></div>" +
          "<div class='barra-sottile'><i id='barraPotenzaBanco' style='width:"+clamp(calc.rapportoCv*100,0,100)+"%'></i></div></div>" +
        "<div class='obiettivo-banco'><div class='etichetta'><span class='cerchio-obiettivo " + (calc.rapportoEff>=1?"raggiunto":"") + "' id='cerchioEfficienza'>" + (calc.rapportoEff>=1?"✓":"") + "</span>EFFICIENZA</div>" +
          "<div class='valori'><b class='verde-t' id='valEfficienza'>" + dec1(calc.eff) + "%</b> <span>/ " + dec1(def.obEff) + "%</span></div>" +
          "<div class='barra-sottile verde'><i id='barraEfficienzaBanco' style='width:"+clamp(calc.rapportoEff*100,0,100)+"%'></i></div></div>" +
      "</div>" +
      "<div class='riga-bottoni' style='margin-top:10px; align-items:center;'><div style='border:1.5px dashed var(--bordo); border-radius:12px; padding:10px 12px; font-size:13px; color:#cfe5f2; text-align:center;'>Trascina ogni cursore nella banda verde.</div>" +
      "<button class='btn-scuro' id='btnAutoRegolazione-BANCO' style='color:var(--azzurro); border-color:var(--azzurro);'>🔧 AUTO-REGOLAZIONE</button></div>" +
    "</div>" +
    cartaRegolazioneHtml("miscela") +
    cartaRegolazioneHtml("anticipo") +
    cartaRegolazioneHtml("fasatura");
  /* collega eventi */
  $$("#pannelloRegolazione [data-passo]").forEach(b => b.addEventListener("click", () => {
    const [chiave, segno] = b.dataset.passo.split(":");
    const p = PARAM_REGOLAZIONE[chiave];
    const reg = regolazioneDi(S.motoreCorrente);
    reg[chiave] = clamp(Math.round((reg[chiave] + parseInt(segno,10)*p.passo)*10)/10, p.min, p.max);
    const sc = document.getElementById("scivolo_" + chiave);
    if(sc) sc.value = reg[chiave];
    aggiornaLettureRegolazione();
    salvaTraUnPo();
  }));
  for(const chiave of ["miscela","anticipo","fasatura"]){
    const sc = document.getElementById("scivolo_" + chiave);
    if(sc) sc.addEventListener("input", () => {
      const p = PARAM_REGOLAZIONE[chiave];
      regolazioneDi(S.motoreCorrente)[chiave] = clamp(parseFloat(sc.value), p.min, p.max);
      aggiornaLettureRegolazione();
      salvaTraUnPo();
    });
  }
  const btnAuto = document.getElementById("btnAutoRegolazione-BANCO");
  if(btnAuto) btnAuto.addEventListener("click", () => {
    const reg = regolazioneDi(S.motoreCorrente);
    reg.miscela = 13.9;
    if(sbloccaValore("anticipo")) reg.anticipo = 26;
    if(sbloccaValore("fasatura")) reg.fasatura = 3;
    salva();
    renderizzaRegolazione();
    mostraToast("Regolazione automatica applicata: cerca il miglior compromesso potenza/efficienza.");
  });
  $$("#pannelloRegolazione [data-vai-ricerca]").forEach(b => b.addEventListener("click", () => {
    ramoSelezionato = b.dataset.vaiRicerca;
    vaiSchermo("ricerca");
  }));
  aggiornaLettureRegolazione();
}
function aggiornaLettureRegolazione(){
  const i = S.motoreCorrente;
  const def = defMotore(i);
  const calc = calcolaMotore(i);
  const reg = regolazioneDi(i);
  for(const chiave of ["miscela","anticipo","fasatura"]){
    const el = document.getElementById("valore_" + chiave);
    if(el) el.innerHTML = PARAM_REGOLAZIONE[chiave].mostra(reg[chiave]) + "<small> " + PARAM_REGOLAZIONE[chiave].unita + "</small>";
    const avviso = document.getElementById("avviso_" + chiave);
    if(avviso){
      if(chiave === "miscela"){
        avviso.textContent = reg.miscela < 12 ? "MISCELA RICCA" : reg.miscela > 17 ? "MISCELA MAGRA" : (calc.sottosistemi.miscela < 0.25 ? "SERVONO COMPONENTI" : "");
        avviso.style.color = reg.miscela >= 12 && reg.miscela <= 17 ? "var(--ambra)" : "var(--rosso)";
      } else if(chiave === "anticipo"){
        avviso.textContent = calc.battito ? "BATTITO IN TESTA!" : "";
        avviso.style.color = "var(--rosso)";
      }
    }
    disegnaCurvaRegolazione("curva_" + chiave, chiave);
  }
  const vp = $("#valPotenza"); if(vp) vp.textContent = formattaCv(calc.cv);
  const ve = $("#valEfficienza"); if(ve) ve.textContent = dec1(calc.eff) + "%";
  const bp = $("#barraPotenzaBanco"); if(bp) bp.style.width = clamp(calc.rapportoCv*100,0,100) + "%";
  const be = $("#barraEfficienzaBanco"); if(be) be.style.width = clamp(calc.rapportoEff*100,0,100) + "%";
  const cp = $("#cerchioPotenza"); if(cp){ cp.className = "cerchio-obiettivo" + (calc.rapportoCv>=1?" raggiunto":""); cp.textContent = calc.rapportoCv>=1 ? "✓" : ""; }
  const ce = $("#cerchioEfficienza"); if(ce){ ce.className = "cerchio-obiettivo" + (calc.rapportoEff>=1?" raggiunto":""); ce.textContent = calc.rapportoEff>=1 ? "✓" : ""; }
  const pill = $("#pillBattito");
  if(pill){ pill.classList.toggle("attivo", calc.battito); pill.innerHTML = "<i></i>BATTITO" + (calc.battito ? " IN TESTA!" : ""); }
  aggiornaIntestazione(calc);
}

/* ---------- BANCO: assetto ---------- */
function renderizzaAssetto(){
  const i = S.motoreCorrente;
  const def = defMotore(i);
  const ass = assetto(i);
  const ordini = ORDINI[def.disp] || ORDINI.mono;
  $("#pannelloAssetto").innerHTML =
    "<div class='pannello'><div class='pannello-titolo'>Configurazione del motore</div>" +
    "<div class='testo-debole'>" + escapeHtml(def.nome) + " · " + " " + testoCilindri(def.cyl) + " · " + escapeHtml(DISPOSIZIONI[def.disp]) + " · " + def.tempi + " tempi. La forma segue la disposizione originale del motore; qui scegli corona del pistone e ordine di accensione.</div></div>" +
    "<div class='sezione-titolo'>Corona del pistone (8 varianti)</div>" +
    "<div class='griglia-scelle'>" + CORONE.map(c =>
      "<button class='scelta "+(ass.corona===c.id?"attiva":"")+"' data-corona='"+c.id+"'><div class='nome-scelta'>" + escapeHtml(c.nome) + "</div><div class='desc-scelta'>" + escapeHtml(c.desc) + "</div></button>"
    ).join("") + "</div>" +
    "<div class='sezione-titolo'>Ordine di accensione</div>" +
    "<div class='griglia-scelle'>" + ordini.map(o =>
      "<button class='scelta "+(ass.ordine===o.id?"attiva":"")+"' data-ordine='"+o.id+"'><div class='nome-scelta'>" + escapeHtml(o.nome) + "</div><div class='desc-scelta'>" + escapeHtml(o.desc) + "</div></button>"
    ).join("") + "</div>" +
    "<div class='testo-debole' style='margin-top:10px;'>Il suono del motore segue l'ordine di accensione: cambialo e premi il pedale nella schermata Motore per sentire la differenza. Dal quinto cilindro in poi, nelle versioni complete, l'ordine si può anche scrivere a mano.</div>";
  $$("#pannelloAssetto [data-corona]").forEach(b => b.addEventListener("click", () => {
    assetto(S.motoreCorrente).corona = b.dataset.corona;
    salva(); renderizzaAssetto();
    mostraToast("Corona del pistone: " + (CORONE.find(c=>c.id===b.dataset.corona)||{}).nome);
  }));
  $$("#pannelloAssetto [data-ordine]").forEach(b => b.addEventListener("click", () => {
    assetto(S.motoreCorrente).ordine = b.dataset.ordine;
    salva(); renderizzaAssetto();
    mostraToast("Ordine di accensione aggiornato: ascolta il nuovo suono!");
    AudioMotore.assicura();
  }));
}

/* ---------- Navigazione ---------- */
const SCHERMI = {casse:"schermo-casse", ricerca:"schermo-ricerca", motore:"schermo-motore", collezione:"schermo-collezione", banco:"schermo-banco"};
function vaiSchermo(nome){
  $$(".voce-nav").forEach(b => b.classList.toggle("attiva", b.dataset.nav === nome));
  for(const k of Object.keys(SCHERMI)){
    const el = document.getElementById(SCHERMI[k]);
    if(el) el.classList.toggle("attivo", k === nome);
  }
  const main = document.querySelector("main");
  if(main) main.scrollTop = 0;
  if(nome === "casse"){ renderizzaCasse(); }
  if(nome === "ricerca"){ renderizzaRicerca(); }
  if(nome === "collezione"){ renderizzaCollezione(); }
  if(nome === "banco"){
    renderizzaGara(); renderizzaRegolazione(); renderizzaAssetto();
    AudioMotore.aggiorna(0,0,defMotore(S.motoreCorrente),0);
  }
  if(nome === "motore"){ renderizzaComponenti(); }
}
function collegaNavigazione(){
  $$(".voce-nav").forEach(b => b.addEventListener("click", () => vaiSchermo(b.dataset.nav)));
  $$(".sotto-scheda[data-sottoscheda]").forEach(b => b.addEventListener("click", () => {
    $$(".sotto-scheda[data-sottoscheda]").forEach(x => x.classList.toggle("attiva", x === b));
    const isCasse = b.dataset.sottoscheda === "casse";
    $("#pannelloCasse").classList.toggle("nascosto", !isCasse);
    $("#pannelloCarte").classList.toggle("nascosto", isCasse);
    if(!isCasse) renderizzaCarte(); else renderizzaCasse();
  }));
  $$(".sotto-scheda[data-banco]").forEach(b => b.addEventListener("click", () => {
    $$(".sotto-scheda[data-banco]").forEach(x => x.classList.toggle("attiva", x === b));
    const quale = b.dataset.banco;
    $("#pannelloGara").classList.toggle("nascosto", quale !== "gara");
    $("#pannelloRegolazione").classList.toggle("nascosto", quale !== "regolazione");
    $("#pannelloAssetto").classList.toggle("nascosto", quale !== "assetto");
    if(quale === "gara") renderizzaGara();
    if(quale === "regolazione") renderizzaRegolazione();
    if(quale === "assetto") renderizzaAssetto();
  }));
}

/* ---------- Guadagni offline ---------- */
function guadagniOffline(){
  const ora = Date.now();
  const trascorsiSec = Math.floor((ora - (S.ultimaVolta||ora))/1000);
  S.ultimaVolta = ora;
  if(trascorsiSec < 90) return;
  const minuti = Math.min(180, trascorsiSec/60);
  const calc = calcolaMotore(S.motoreCorrente);
  const guadagno = calc.reddito * minuti * 0.55;
  if(guadagno > 0){
    S.soldi += guadagno;
    const minutiTesto = Math.round(minuti);
    apriModale("<h2>🌙 Mentre eri assente...</h2>" +
      "<div class='testo'>Il motore ha continuato a lavorare in officina per circa <b>" + minutiTesto + " minuti</b> (massimo 3 ore di guadagni offline).</div>" +
      "<div class='riga-obiettivo'><div class='icona-obiettivo'>💰</div><div class='testi'><div class='nome-obiettivo'>Guadagni offline</div><div class='premi'>+ " + soldi(guadagno) + "</div></div></div>" +
      "<div class='testo-debole'>Anche le ricerche in corso sono avanzate durante la tua assenza.</div>" +
      "<button class='btn-verde' id='btnChiudiModale' style='width:100%;'>RITIRA E TORNA IN OFFICINA</button>");
  }
}

/* ---------- Avvio ---------- */
function collegaPedale(){
  const palco = $("#palco");
  const btn = $("#btnAccelerare");
  const premi = (e) => {
    if(e && e.preventDefault) e.preventDefault();
    premuto = true;
    AudioMotore.assicura();
    btn.classList.add("premuto");
  };
  const rilascia = (e) => {
    premuto = false;
    btn.classList.remove("premuto");
  };
  palco.addEventListener("pointerdown", premi);
  btn.addEventListener("pointerdown", premi);
  window.addEventListener("pointerup", rilascia);
  window.addEventListener("pointercancel", rilascia);
  palco.addEventListener("contextmenu", e => e.preventDefault());
  btn.addEventListener("contextmenu", e => e.preventDefault());
  btn.addEventListener("keydown", e => { if(e.code === "Space"){ e.preventDefault(); premi(e); } });
  btn.addEventListener("keyup", e => { if(e.code === "Space"){ e.preventDefault(); rilascia(e); } });
}
function avvia(){
  controllaGiorno();
  aggiornaTentativi();
  controllaRicerche();
  collegaNavigazione();
  collegaPedale();
  /* pulsante di attivazione/disattivazione suono */
  const widget = $(".widget-giri");
  const btnSuono = document.createElement("button");
  btnSuono.id = "btnSuono";
  btnSuono.title = "Suono del motore";
  btnSuono.style.cssText = "font-size:17px; padding:4px 6px; margin-left:2px;";
  btnSuono.textContent = S.suono ? "🔊" : "🔇";
  btnSuono.addEventListener("click", () => {
    S.suono = !S.suono;
    btnSuono.textContent = S.suono ? "🔊" : "🔇";
    if(S.suono) AudioMotore.assicura(); else AudioMotore.scena();
    salvaTraUnPo();
    mostraToast(S.suono ? "Suono del motore attivato." : "Suono del motore disattivato.");
  });
  if(widget) widget.insertBefore(btnSuono, $(".anello-soldi"));
  const anello = $(".anello-soldi");
  if(anello) anello.addEventListener("click", () => {
    S.autoRev = !S.autoRev;
    salvaTraUnPo();
    mostraToast(S.autoRev ? "Accelerata automatica attivata: il motore sale da solo al limite." : "Accelerata automatica disattivata.");
    if(S.autoRev) AudioMotore.assicura();
  });
  $("#btnCertifica").addEventListener("click", () => {
    if(S.certificati[S.motoreCorrente]) costruisciProssimo();
    else certificaMotore();
  });
  const soldiBtn = $("#uiSoldiBtn");
  if(soldiBtn) soldiBtn.addEventListener("click", apriNegozio);
  guadagniOffline();
  renderizzaComponenti();
  renderizzaCasse();
  renderizzaCarte();
  renderizzaRicerca();
  renderizzaCollezione();
  renderizzaGara();
  renderizzaRegolazione();
  renderizzaAssetto();
  aggiornaIntestazione();
  aggiornaBarraObiettivi();
  /* ciclo principale */
  let ultimo = performance.now();
  function ciclo(ora){
    const dt = clamp((ora - ultimo)/1000, 0, 0.25);
    ultimo = ora;
    const schermoMotoreAttivo = $("#schermo-motore").classList.contains("attivo");
    const schermoBancoAttivo = $("#schermo-banco").classList.contains("attivo");
    if(schermoMotoreAttivo || schermoBancoAttivo || garaStato){
      if(schermoMotoreAttivo) aggiornaSim(dt);
      else { /* al banco: mantieni il disegno fermo ma aggiorna l'audio gara */ }
      aggiornaGaraTick(dt);
      if(schermoBancoAttivo && garaStato){
        disegnaMotore(angoloAlbero, S.motoreCorrente, {mancate:0, accensione:0.6});
      }
    }
    requestAnimationFrame(ciclo);
  }
  requestAnimationFrame(ciclo);
  /* orologi secondari */
  setInterval(() => {
    aggiornaTentativi();
    aggiornaTimerBanchi();
  }, 1000);
  setInterval(() => { aggiornamentiPeriodici(); }, 4000);
  document.addEventListener("visibilitychange", () => {
    if(document.hidden){ AudioMotore.scena(); salva(); }
    else { S.ultimaVolta = Date.now(); }
  });
  window.addEventListener("beforeunload", salva);
}
function aggiornamentiPeriodici(){
  if($("#schermo-motore").classList.contains("attivo")) renderizzaComponenti();
  if($("#schermo-casse").classList.contains("attivo") && !$("#pannelloCasse").classList.contains("nascosto")) renderizzaCasse();
  aggiornaBarraObiettivi();
  salvaTraUnPo();
}
if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", avvia);
else avvia();
})();
