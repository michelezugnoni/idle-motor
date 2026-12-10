/* Modulo disegno.js — Motori Idle (replica in italiano) */
import { defMotore, livelliDi, ordineDi } from "./stato.js";
import { $, clamp } from "./util.js";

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

export { disegnaMotore };
