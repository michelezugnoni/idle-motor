/* Modulo audio.js — Motori Idle (replica in italiano) */
import { S } from "./stato.js";
import { clamp } from "./util.js";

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

export { AudioMotore };
