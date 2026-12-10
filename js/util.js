/* Modulo util.js — Motori Idle (replica in italiano) */

/* ---------- Utilità ---------- */
const $ = (s, r) => (r||document).querySelector(s);
const $$ = (s, r) => Array.from((r||document).querySelectorAll(s));
const clamp = (v,a,b) => Math.max(a, Math.min(b, v));
const lerp = (a,b,t) => a + (b-a)*t;
const gauss = (x, mu, sigma) => Math.exp(-((x-mu)*(x-mu))/(2*sigma*sigma));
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
function formattaCv(v){
  if(v >= 1000) return formattaGrande(v);
  if(v >= 100) return dec1(v);
  if(v >= 10) return dec1(v);
  return dec2(v).replace(/0$/, "").replace(/,$/, "");
}
function formattaPercentuale(v){ return dec1(v) + "%"; }
function numeroRomano(n){
  const tabella = [[10,"X"],[9,"IX"],[5,"V"],[4,"IV"],[1,"I"]];
  let s = "";
  for(const [v,r] of tabella){ while(n >= v){ s += r; n -= v; } }
  return s;
}
function escapeHtml(s){
  return String(s).replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
}
export { $, $$, clamp, lerp, gauss, formattaIntero, formattaGrande, soldi, dec1, dec2, durataBreve, chiaveData, randomTra, scegli, escapeHtml, numeroRomano, formattaCv, formattaPercentuale };
