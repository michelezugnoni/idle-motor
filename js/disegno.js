/* ============================================================
   DISEGNO MOTORE — Cutaway 2D stile blueprint
   Disposizioni: mono, parallelo, V, boxer, inline, radiale, W
   ============================================================ */
import { defMotore, livelliDi, ordineDi } from "./stato.js";
import { $, clamp } from "./util.js";

const canvas = $("#engineCanvas");
const ctx = canvas.getContext("2d");

/* ------- Config per disposizione ------- */
const LAYOUT = {
  mono:      { type:"inline",   cylinders:1,  angle:0,   offsetX:0, offsetY:0 },
  parallelo: { type:"inline",   cylinders:2,  angle:0,   offsetX:0, offsetY:0 },
  inline:    { type:"inline",   cylinders:4,  angle:0,   offsetX:0, offsetY:0 },
  V:         { type:"V",        cylinders:6,  angle:90,  offsetX:0, offsetY:0 },
  boxer:     { type:"boxer",    cylinders:4,  angle:180, offsetX:0, offsetY:0 },
  radiale:   { type:"radial",   cylinders:7,  angle:0,   offsetX:0, offsetY:0 },
  W:         { type:"W",        cylinders:12, angle:60,  offsetX:0, offsetY:0 }
};

/* Cylinder dimensions based on count */
function cylDim(n, disp) {
  if (disp === "radiale") {
    const r = n <= 5 ? 110 : n <= 9 ? 95 : 85;
    return { bore:r*0.38, stroke:r*0.55, rod:r*0.65, radius:r };
  }
  if (disp === "W") return { bore:38, stroke:52, rod:62, vOffset:28 };
  if (disp === "V") return { bore:42, stroke:58, rod:68, vOffset:32 };
  if (disp === "boxer") return { bore:44, stroke:60, rod:70 };
  /* inline/parallelo/mono */
  const w = n === 1 ? 90 : n === 2 ? 70 : n <= 4 ? 58 : 48;
  return { bore:w, stroke:w*1.3, rod:w*1.6 };
}

/* Firing phase per cylinder */
function faseCilindro(i, n, disp, ordineId) {
  const step = (Math.PI*2) / Math.max(1,n);
  let idx = i;
  if (ordineId === "incrociato" && disp === "inline") {
    const half = Math.ceil(n/2);
    idx = (i % 2 === 0) ? (i/2) : (half + Math.floor(i/2));
  }
  if (disp === "radiale") idx = (i * 2) % n;  // radial skip-fire
  return idx * step;
}

/* ------- Drawing primitives ------- */
function drawPiston(x, y, angle, phase, highlighted, dim, opts={}) {
  const {bore, stroke, rod} = dim;
  const crankAngle = angle + phase;
  const wristY = y - stroke/2 + Math.cos(crankAngle) * stroke/2;
  const rodAngle = Math.asin(clamp(Math.sin(crankAngle) * (stroke/2) / rod, -1, 1));
  const crankX = x + Math.sin(crankAngle) * stroke/2;
  const crankY = y + Math.cos(crankAngle) * stroke/2;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  /* Cylinder barrel */
  const barrelH = stroke + 24;
  ctx.fillStyle = highlighted ? "#ff8800" : (opts.misfire ? "#6b3a16" : "#3a4a5a");
  ctx.strokeStyle = "#2d4a5e";
  ctx.lineWidth = 2;
  roundRect(-bore/2, -barrelH/2, bore, barrelH, 4, true, true);

  /* Cooling fins (inline/V/boxer) */
  if (opts.fins) {
    ctx.fillStyle = "#2a3a4a";
    for (let fy = -barrelH/2 + 10; fy < barrelH/2 - 10; fy += 14) {
      roundRect(-bore/2 - 6, fy, bore + 12, 4, 1, true, false);
    }
  }

  /* Piston crown from opts.corona */
  const crown = opts.corona || {id:"piatta"};
  const crownH = 10;
  ctx.fillStyle = highlighted ? "#ffaa00" : "#c8d0d8";
  ctx.strokeStyle = "#5a6a7a";
  ctx.lineWidth = 1.5;
  if (crown.id === "cupola") {
    ctx.beginPath();
    ctx.moveTo(-bore/2+2, -crownH/2);
    ctx.quadraticCurveTo(0, -crownH/2 - 6, bore/2-2, -crownH/2);
    ctx.lineTo(bore/2-2, crownH/2);
    ctx.lineTo(-bore/2+2, crownH/2);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (crown.id === "piatta") {
    roundRect(-bore/2+2, -crownH/2, bore-4, crownH, 2, true, true);
  } else if (crown.id === "scavata") {
    roundRect(-bore/2+2, -crownH/2, bore-4, crownH, 2, true, true);
    ctx.fillStyle = "#1a2a3a";
    ctx.beginPath(); ctx.arc(0, 0, bore*0.25, 0, Math.PI*2); ctx.fill();
  }

  /* Wrist pin */
  ctx.fillStyle = "#888";
  ctx.beginPath(); ctx.arc(0, -crownH/2 + 4, 3, 0, Math.PI*2); ctx.fill();

  /* Connecting rod */
  ctx.strokeStyle = "#5a6a7a";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, crownH/2);
  ctx.lineTo(Math.sin(rodAngle) * rod, -stroke/2 + Math.cos(rodAngle) * rod);
  ctx.stroke();
  /* Rod big end */
  ctx.fillStyle = "#4a5a6a";
  ctx.beginPath();
  ctx.arc(Math.sin(rodAngle) * rod, -stroke/2 + Math.cos(rodAngle) * rod, 8, 0, Math.PI*2);
  ctx.fill();

  /* Valves (top of cylinder) */
  if (opts.valves) {
    const vx = bore * 0.28;
    ctx.fillStyle = "#3aa0ff"; // intake
    ctx.beginPath(); ctx.arc(-vx, -barrelH/2 + 8, 5, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = "#ff7a5a"; // exhaust
    ctx.beginPath(); ctx.arc(vx, -barrelH/2 + 8, 5, 0, Math.PI*2); ctx.fill();
    /* Valve stems */
    ctx.strokeStyle = "#888";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-vx, -barrelH/2 + 13); ctx.lineTo(-vx, -barrelH/2 + 28);
    ctx.moveTo(vx, -barrelH/2 + 13); ctx.lineTo(vx, -barrelH/2 + 28);
    ctx.stroke();
  }

  ctx.restore();

  /* Crank pin (drawn at main crank center) */
  return { crankX: x + Math.sin(crankAngle) * stroke/2, crankY: y + Math.cos(crankAngle) * stroke/2 };
}

function drawCrankCenter(x, y, radius, highlighted) {
  ctx.fillStyle = highlighted ? "#ffaa00" : "#4a5a6a";
  ctx.strokeStyle = "#2a3a4a";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI*2); ctx.fill(); ctx.stroke();
  /* Bolt holes */
  ctx.fillStyle = "#1a2a3a";
  for (let i=0;i<6;i++) {
    const a = i * Math.PI/3;
    ctx.beginPath(); ctx.arc(x + Math.cos(a)*radius*0.55, y + Math.sin(a)*radius*0.55, 4, 0, Math.PI*2); ctx.fill();
  }
}

function roundRect(x, y, w, h, r, fill, stroke) {
  ctx.beginPath();
  ctx.moveTo(x+r, y);
  ctx.lineTo(x+w-r, y);
  ctx.quadraticCurveTo(x+w, y, x+w, y+r);
  ctx.lineTo(x+w, y+h-r);
  ctx.quadraticCurveTo(x+w, y+h, x+w-r, y+h);
  ctx.lineTo(x+r, y+h);
  ctx.quadraticCurveTo(x, y+h, x, y+h-r);
  ctx.lineTo(x, y+r);
  ctx.quadraticCurveTo(x, y, x+r, y);
  ctx.closePath();
  if (fill) ctx.fill();
  if (stroke) ctx.stroke();
}

/* Turbo visual */
function drawTurbo(x, y, level) {
  if (level <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  const size = 22 + level * 3;
  ctx.strokeStyle = "#7dd3fc";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, size, 0, Math.PI*2);
  ctx.stroke();
  ctx.fillStyle = "rgba(125,211,252,0.15)";
  ctx.fill();
  /* Blades */
  ctx.strokeStyle = "#7dd3fc";
  ctx.lineWidth = 1.5;
  for (let i=0;i<6;i++) {
    const a = (Date.now()/500 + i*Math.PI/3) % (Math.PI*2);
    ctx.beginPath();
    ctx.moveTo(Math.cos(a)*size*0.3, Math.sin(a)*size*0.3);
    ctx.lineTo(Math.cos(a)*size*0.9, Math.sin(a)*size*0.9);
    ctx.stroke();
  }
  ctx.restore();
}

/* ------- Main draw function ------- */
export function disegnaMotore(angoloAlbero, engineIdx, {mancate, accensione, corona}) {
  const def = defMotore(engineIdx);
  const n = def.cyl;
  const disp = def.disp;
  const ordineId = ordineDi(engineIdx).id;
  const dim = cylDim(n, disp);
  const turboLv = livelliDi(engineIdx, "turbo") || 0;

  const W = canvas.width;
  const H = canvas.height;
  const cx = W/2;
  const cy = H/2 + 20;

  ctx.clearRect(0, 0, W, H);

  /* Blueprint grid already in CSS background */

  const layout = LAYOUT[disp] || LAYOUT.inline;
  const cylinders = layout.cylinders || n;
  const angle = layout.angle * Math.PI/180;

  /* Collect crank positions for main crank drawing */
  const crankPositions = [];

  if (disp === "radiale") {
    /* Radial: cylinders around center crank */
    const radius = dim.radius;
    for (let i = cylinders-1; i >= 0; i--) {
      const phase = faseCilindro(i, cylinders, disp, ordineId);
      const cylAngle = (i / cylinders) * Math.PI*2 - Math.PI/2;
      const x = cx + Math.cos(cylAngle) * radius;
      const y = cy + Math.sin(cylAngle) * radius;
      const highlighted = (i === Math.floor(accensione * cylinders) % cylinders);
      const pos = drawPiston(x, y, cylAngle, phase, highlighted, dim, {
        misfire: mancate > 15 && highlighted,
        fins: false,
        valves: true,
        engineIdx,
        corona
      });
      crankPositions.push(pos);
    }
    /* Main crank at center */
    drawCrankCenter(cx, cy, 36, false);

  } else if (disp === "V" || disp === "W") {
    /* V / W: two banks */
    const bankAngle = angle/2;
    const banks = disp === "W" ? 4 : 2;
    const perBank = Math.ceil(cylinders / banks);
    const spacing = Math.max(dim.bore + 20, 70);
    const bankOffsets = disp === "W"
      ? [-angle*1.5, -angle/2, angle/2, angle*1.5]
      : [-bankAngle, bankAngle];

    bankOffsets.forEach((bankAng, b) => {
      const start = b * perBank;
      const count = Math.min(perBank, cylinders - start);
      const x0 = cx - (count-1) * spacing/2;
      for (let k = 0; k < count; k++) {
        const i = start + k;
        if (i >= cylinders) break;
        const x = x0 + k * spacing;
        const y = cy + Math.tan(bankAng) * (dim.vOffset || 0);
        const phase = faseCilindro(i, cylinders, disp, ordineId);
        const highlighted = (i === Math.floor(accensione * cylinders) % cylinders);
        const pos = drawPiston(x, y, bankAng, phase, highlighted, dim, {
          misfire: mancate > 15 && highlighted,
          fins: true,
          valves: true,
          engineIdx,
          corona
        });
        crankPositions.push(pos);
      }
    });
    /* Crank center between banks */
    drawCrankCenter(cx, cy + (disp==="W"?0:0), 32, false);

  } else if (disp === "boxer") {
    /* Boxer: opposed cylinders, single crank */
    const count = cylinders;
    const spacing = dim.bore + 22;
    const x0 = cx - (count/2 - 0.5) * spacing;
    for (let k = 0; k < count; k++) {
      const i = k;
      const x = x0 + k * spacing;
      const bankAng = (k % 2 === 0) ? Math.PI : 0; // opposed
      const phase = faseCilindro(i, cylinders, disp, ordineId);
      const highlighted = (i === Math.floor(accensione * cylinders) % cylinders);
      const pos = drawPiston(x, cy, bankAng, phase, highlighted, dim, {
        misfire: mancate > 15 && highlighted,
        fins: true,
        valves: true,
        engineIdx,
        corona
      });
      crankPositions.push(pos);
    }
    drawCrankCenter(cx, cy + 120, 30, false);

  } else {
    /* Inline, parallel, mono */
    const count = cylinders;
    const spacing = Math.max(dim.bore + 18, count <= 2 ? 80 : 68);
    const x0 = cx - (count-1) * spacing/2;
    const y = cy + 110;
    for (let k = count-1; k >= 0; k--) {
      const i = k;
      const x = x0 + k * spacing;
      const phase = faseCilindro(i, cylinders, disp, ordineId);
      const highlighted = (i === Math.floor(accensione * cylinders) % cylinders);
      const pos = drawPiston(x, y, -Math.PI/2, phase, highlighted, dim, {
        misfire: mancate > 15 && highlighted,
        fins: count >= 5,
        valves: true,
        engineIdx,
        corona
      });
      crankPositions.push(pos);
    }
    /* Crankshaft line */
    ctx.strokeStyle = "#4a5a6a";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x0 - spacing*0.3, y);
    ctx.lineTo(x0 + (count-1)*spacing + spacing*0.3, y);
    ctx.stroke();
    /* Main journals */
    ctx.fillStyle = "#3a4a5a";
    for (let k = -1; k <= count; k++) {
      const jx = x0 + k * spacing;
      ctx.beginPath(); ctx.arc(jx, y, 14, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = "#1a2a3a";
      ctx.beginPath(); ctx.arc(jx, y, 6, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = "#3a4a5a";
    }
  }

  /* Turbo */
  if (turboLv > 0) {
    const tx = cx + (disp === "radiale" ? 180 : 150);
    const ty = cy - 40;
    drawTurbo(tx, ty, turboLv);
  }
}