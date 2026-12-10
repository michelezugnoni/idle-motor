/* Dati di gioco — Motori Idle (replica in italiano)
   Tutti i testi sono originali. I motori sono configurazioni parametriche. */

const DISPOSIZIONI = {
  mono:      "Monocilindrico",
  parallelo: "Bicilindrico parallelo",
  V:         "A V",
  boxer:     "Boxer a cilindri contrapposti",
  inline:    "In linea",
  radiale:   "Radiale",
  W:         "A W"
};

/* nome, cilindrata cc, cilindri, disposizione, tempi, CV di serie,
   obiettivo CV, obiettivo efficienza %, giri massimi, reddito base (€/min),
   costo base primo livello, scheda informativa, tratto caratteristico */
const MOTORI = [
  {nome:"TOSAERBA",      cc:50,    cyl:1,  disp:"mono",      tempi:2, cv:3,   obCv:9.5,   obEff:28, giri:7500,  reddito:6,    costo:4,    fatto:"Il primo motore trema, fuma e tossisce: è il punto di partenza di ogni officina che si rispetti.", tratto:"Leggero, rumoroso e testardo."},
  {nome:"CICLOMOTORE",   cc:50,    cyl:1,  disp:"mono",      tempi:2, cv:4.2, obCv:14,    obEff:29, giri:8000,  reddito:9,    costo:7,    fatto:"Da decenni il ciclomotore è la palestra meccanica dei giovani: semplice, economico, indistruttibile.", tratto:"Piccolo ma instancabile."},
  {nome:"MOTOCROSS 125", cc:125,   cyl:1,  disp:"mono",      tempi:2, cv:11,  obCv:38,    obEff:30, giri:10500, reddito:26,   costo:16,   fatto:"Un 125 da cross eroga potenza a regimi che su un'auto sarebbero fantascienza.", tratto:"Sale di giri che è un piacere."},
  {nome:"BICILINDRICO NEVE", cc:500, cyl:2, disp:"parallelo", tempi:2, cv:38, obCv:120,   obEff:29, giri:8000,  reddito:80,   costo:45,   fatto:"I motori da motoslitta devono partire a -30 °C e non perdonare mai colpi di acceleratore.", tratto:"Nato per la neve profonda."},
  {nome:"MONOCILINDRICO 650", cc:650, cyl:1, disp:"mono",    tempi:4, cv:42,  obCv:135,   obEff:31, giri:7000,  reddito:95,   costo:55,   fatto:"Un solo pistone grande come una tazza: coppia ai bassi e vibrazioni che si sentono nelle ossa.", tratto:"Aria e spinta, senza fronzoli."},
  {nome:"BICILINDRICO PARALLELO", cc:650, cyl:2, disp:"parallelo", tempi:4, cv:55, obCv:185, obEff:31, giri:9000, reddito:130, costo:75, fatto:"Col sesto motore si sbloccano la Coppa Settimanale e gli eventi giornalieri.", tratto:"Equilibrato e pronto a correre."},
  {nome:"V-TWIN 750",     cc:750,  cyl:2,  disp:"V",         tempi:4, cv:62,  obCv:215,   obEff:30, giri:8500,  reddito:150,  costo:90,   fatto:"Il V-twin pulsa irregolare e per questo suona inconfondibile.", tratto:"Suono pieno, coppia generosa."},
  {nome:"BOXER 850",      cc:850,  cyl:2,  disp:"boxer",     tempi:4, cv:68,  obCv:240,   obEff:32, giri:9000,  reddito:170,  costo:100,  fatto:"Con i cilindri contrapposti orizzontalmente, le vibrazioni si annullano a vicenda.", tratto:"Morbido come un orologio."},
  {nome:"TRICILINDRICO 900", cc:900, cyl:3, disp:"inline",   tempi:4, cv:78,  obCv:280,   obEff:31, giri:11000, reddito:200,  costo:120,  fatto:"Tre cilindri: il compromesso perfetto tra coppia ai bassi e salita di giri.", tratto:"Canta in salita."},
  {nome:"QUATTRO IN LINEA", cc:1000, cyl:4, disp:"inline",   tempi:4, cv:105, obCv:380,   obEff:31, giri:12000, reddito:270,  costo:160,  fatto:"La disposizione più classica dello sport: quattro cilindri in fila e un urlo inconfondibile.", tratto:"Urla fino a 12.000 giri."},
  {nome:"BOXER QUATTRO",  cc:2000, cyl:4, disp:"boxer",     tempi:4, cv:120, obCv:430,   obEff:30, giri:7500,  reddito:310,  costo:185,  fatto:"Quattro cilindri piatti: baricentro basso e carattere da vera sportiva.", tratto:"Piatto e preciso."},
  {nome:"CINQUE IN LINEA", cc:2500, cyl:5, disp:"inline",    tempi:4, cv:160, obCv:590,   obEff:32, giri:9000,  reddito:420,  costo:250,  fatto:"Dal quinto cilindro in poi puoi scrivere il tuo ordine di accensione personalizzato.", tratto:"Ordine di accensione su misura."},
  {nome:"SEI IN LINEA",   cc:3000, cyl:6,  disp:"inline",    tempi:4, cv:220, obCv:820,   obEff:33, giri:8500,  reddito:580,  costo:350,  fatto:"Il sei in linea è il motore più equilibrato mai costruito: gira liscio come un turbine.", tratto:"Il riferimento degli ingegneri."},
  {nome:"V6 3.5",         cc:3500, cyl:6,  disp:"V",         tempi:4, cv:250, obCv:950,   obEff:31, giri:8000,  reddito:660,  costo:400,  fatto:"Due file da tre cilindri: compatto quanto basta, nobile quanto serve.", tratto:"Il cuore massiccio delle ammiraglie."},
  {nome:"RADIALE-5",      cc:7400, cyl:5,  disp:"radiale",   tempi:4, cv:180, obCv:480,   obEff:26, giri:2200,  reddito:500,  costo:300,  fatto:"I radiali raffreddano ad aria: ogni cilindro ha le sue alette esposte al vento.", tratto:"Alette al vento. Letteralmente."},
  {nome:"RADIALE-7",      cc:12000,cyl:7,  disp:"radiale",   tempi:4, cv:260, obCv:1050,  obEff:26, giri:2100,  reddito:700,  costo:420,  fatto:"Sette cilindri a stella: sembra un girasole costruito per volare.", tratto:"Sette stelle in cerchio."},
  {nome:"V8 5.0",         cc:5000, cyl:8,  disp:"V",         tempi:4, cv:380, obCv:1500,  obEff:31, giri:7000,  reddito:1150, costo:700,  fatto:"L'otto a V è la leggenda delle muscle car: coppia ovunque e un brontolio inconfondibile.", tratto:"Il leggendario otto americano."},
  {nome:"RADIALE-9",      cc:13500,cyl:9,  disp:"radiale",   tempi:4, cv:340, obCv:1650,  obEff:28, giri:2000,  reddito:1050, costo:650,  fatto:"Pistone leggero e scintille rapidissime: il radiale-9 ama salire di giri più dei suoi fratelli.", tratto:"Leggero e sempre pronto a girare."},
  {nome:"V10 5.0",        cc:5000, cyl:10, disp:"V",         tempi:4, cv:510, obCv:2050,  obEff:30, giri:8000,  reddito:1500, costo:900,  fatto:"Dieci cilindri, cinque per bancata: il suono si avvicina a quello di una Formula 1 storica.", tratto:"Cinque colpi per bancata."},
  {nome:"V12 6.0",        cc:6000, cyl:12, disp:"V",         tempi:4, cv:580, obCv:2400,  obEff:31, giri:7500,  reddito:1750, costo:1050, fatto:"Il dodici a V è il re dell'equilibrio: potenza vellutata e giri altissimi.", tratto:"Il re dei motori."},
  {nome:"W12 6.0",        cc:6000, cyl:12, disp:"W",         tempi:4, cv:620, obCv:2600,  obEff:29, giri:7000,  reddito:1900, costo:1150, fatto:"La W compatta due V6 in un solo blocco: ingegneria da orologeria.", tratto:"Due motori in uno."},
  {nome:"W16 8.0",        cc:8000, cyl:16, disp:"W",         tempi:4, cv:900, obCv:3800,  obEff:29, giri:8000,  reddito:2700, costo:1650, fatto:"Sedici cilindri: quattro file da quattro, un blocco unico da hypercar.", tratto:"Sedici cilindri, un solo urlo."},
  {nome:"RADIALE-14",     cc:21000,cyl:14, disp:"radiale",   tempi:4, cv:480, obCv:2300,  obEff:25, giri:1800,  reddito:1600, costo:1000, fatto:"Quattordici cilindri doppia stella: il cuore dei grandi aerei d'epoca.", tratto:"Doppia stella da bombardiere."},
  {nome:"CEPPO-28",       cc:71500,cyl:28, disp:"radiale",   tempi:4, cv:1300,obCv:6500,  obEff:24, giri:1600,  reddito:4200, costo:2600, fatto:"Il traguardo finale: 28 cilindri in quattro file, 71,5 litri. Certificalo e ricostruisci tutto da capo, più forte di prima.", tratto:"Il mostro finale: 28 cilindri."}
];

const GRUPPI = [
  {id:"motore",     nome:"Motore"},
  {id:"respiro",    nome:"Respirazione"},
  {id:"accensione", nome:"Accensione e raffreddamento"}
];

/* Modello componenti: stessa struttura per ogni motore, nomi adattati alla disposizione.
   gruppo: 0 Motore, 1 Respirazione, 2 Accensione e raffreddamento.
   cura: tipo di collo di bottiglia che il componente risolve. */
function componentiPerMotore(motore) {
  const d = motore.disp;
  const nome = (m) => m[d] || m.default;
  return [
    {id:"pistoni", gruppo:0, max:14, cv:0.055, eff:0.05, costo:1.0, cura:"potenza",
     nome:nome({mono:"PISTONE MAGGIORATO", radiale:"PISTONI RADIALI", V:"PISTONI SPECIALI", boxer:"PISTONI SPECIALI", W:"PISTONI SPECIALI", default:"PISTONI FORGIATI"}),
     desc:"Aumenta la sezione dei cilindri: più aria, più potenza."},
    {id:"albero", gruppo:0, max:12, cv:0.045, eff:0.03, costo:1.3, cura:"potenza",
     nome:"ALBERO MOTORE",
     desc:"Albero più rigido e leggero, pronto a girare più in alto."},
    {id:"basamento", gruppo:0, max:10, cv:0.030, eff:0.09, costo:1.6, cura:"efficienza",
     nome:"BASAMENTO RAFFORZATO",
     desc:"Struttura più rigida: meno dispersioni, più efficienza."},
    {id:"aspirazione", gruppo:1, max:12, cv:0.040, eff:0.04, costo:1.1, cura:"soffocamento",
     nome:nome({radiale:"COLLETTORE RADIALE", V:"PLENUM DI ASPIRAZIONE", W:"PLENUM DI ASPIRAZIONE", default:"FILTRO ARIA SPORTIVO"}),
     desc:"Fa respirare il motore: via il tappo all'aspirazione."},
    {id:"scarico", gruppo:1, max:12, cv:0.040, eff:0.06, costo:1.1, cura:"soffocamento",
     nome:nome({radiale:"SCARICO RADIALE", default:"SCARICO COMPLETO"}),
     desc:"Scarico più libero: i gas escono senza freni."},
    {id:"valvole", gruppo:1, max:16, cv:0.025, eff:0.09, costo:1.4, cura:"soffocamento",
     nome:nome({radiale:"BILANCIERI RAFFORZATI", default:"VALVOLE MAGGIORI"}),
     desc:"Valvole più grandi: entra ed esce più miscela a ogni giro."},
    {id:"turbo", gruppo:1, max:10, cv:0.090, eff:-0.02, costo:2.6, cura:"soffocamento", requisito:{id:"valvole", lv:3},
     nome:nome({radiale:"COMPRESSORE VOLUMETRICO", default:"TURBOCOMPRESSORE"}),
     desc:"Sovralimentazione vera: l'aria entra spinta, non tirata."},
    {id:"candele", gruppo:2, max:12, cv:0.030, eff:0.05, costo:1.0, cura:"mancate",
     nome:nome({radiale:"DOPPI MAGNETI", default:"CANDELE FREDDE"}),
     desc:"Scintilla più pulita e regolare a ogni accensione."},
    {id:"raffreddamento", gruppo:2, max:14, cv:0.015, eff:0.11, costo:1.3, cura:"surriscaldamento",
     nome:nome({radiale:"ALETTE DI RAFFREDDAMENTO", mono:"ALETTE DEL CILINDRO", default:"RADIATORE IN LEGA"}),
     desc:"Temperature sotto controllo anche a pieno regime."},
    {id:"alimentazione", gruppo:2, max:12, cv:0.045, eff:0.05, costo:1.5, cura:"miscela",
     nome:nome({mono:"CARBURATORE MAGGIORATO", radiale:"CARBURATORI RADIALI", default:"INIEZIONE MAGGIORATA"}),
     desc:"Carburante dosato meglio: miscela più precisa."},
    {id:"centralina", gruppo:2, max:10, cv:0.060, eff:0.04, costo:2.2, cura:"collo", requisito:{id:"alimentazione", lv:3},
     nome:"CENTRALINA RIMAPPATA",
     desc:"Mappa motore aggressiva: più spinta a ogni regime."},
    {id:"intercooler", gruppo:2, max:8, cv:0.050, eff:0.08, costo:2.4, cura:"surriscaldamento", requisito:{id:"turbo", lv:2},
     nome:"SCAMBIATORE D'AMMISSIONE",
     desc:"Aria di sovralimentazione più fredda e densa."}
  ];
}

const ETICHETTE_COLLO = {
  potenza:"Il motore è limitato nella potenza: servono componenti strutturali.",
  soffocamento:"Il motore soffoca: aspirazione o scarico troppo stretti.",
  surriscaldamento:"Il motore si surriscalda: raffreddamento insufficiente.",
  mancate:"Mancate accensioni: la scintilla non è abbastanza pulita.",
  miscela:"La miscela è imprecisa: dosaggio del carburante da raffinare.",
  collo:"Il collo di bottiglia è la gestione elettronica del motore.",
  battito:"Battito in testa: anticipo eccessivo per questo motore."
};

/* ===== Ricerca: 26 progetti in 6 rami ===== */
const RAMI = [
  {id:"carburante", nome:"CARBURANTE",       desc:"Alimentazione e dosaggio della miscela."},
  {id:"accensione", nome:"ACCENSIONE",       desc:"Anticipo scintilla e controllo del battito in testa."},
  {id:"distribuzione", nome:"DISTRIBUZIONE", desc:"Fasatura, valvole e respirazione del motore."},
  {id:"sovralimentazione", nome:"SOVRALIMENTAZIONE", desc:"Pressione di sovralimentazione e aria di ammissione."},
  {id:"centralina", nome:"CENTRALINA",       desc:"Elettronica di gestione e strategie di controllo."},
  {id:"squadra", nome:"SQUADRA",             desc:"Metodi e organizzazione del laboratorio."}
];
/* effetto: {tipo:'potenza'|'efficienza'|'reddito'|'tempoRicerca'|'costoRicerca', valore} oppure {sblocca:'anticipo'|'fasatura'} */
const RICERCHE = [
  /* Carburante */
  {id:"pompa", ramo:"carburante", nome:"POMPA POTENZIATA", desc:"Pompa del carburante a portata maggiorata. +4% potenza.", costo:0.6, tempo:120, effetto:{tipo:"potenza", valore:0.04}},
  {id:"iniettori", ramo:"carburante", nome:"INIETTORI MAGGIORATI", desc:"Portata superiore e risposta immediata. +5% potenza.", costo:1.2, tempo:300, req:"pompa", effetto:{tipo:"potenza", valore:0.05}},
  {id:"regolatore", ramo:"carburante", nome:"REGOLATORE DI PRESSIONE", desc:"Pressione stabile a ogni regime. +3% efficienza.", costo:0.9, tempo:240, req:"iniettori", effetto:{tipo:"efficienza", valore:0.03}},
  {id:"miscela", ramo:"carburante", nome:"MISCELA OTTIMIZZATA", desc:"Dosaggio raffinato in tutta la mappa. +4% efficienza.", costo:1.8, tempo:600, req:"regolatore", effetto:{tipo:"efficienza", valore:0.04}},
  {id:"diretta", ramo:"carburante", nome:"INIEZIONE DIRETTA", desc:"Iniezione in camera per i motori predisposti. +7% potenza.", costo:3.2, tempo:1500, req:"miscela", effetto:{tipo:"potenza", valore:0.07}},
  /* Accensione */
  {id:"stroboscopica", ramo:"accensione", nome:"LUCE STROBOSCOPICA", desc:"Sblocca la regolazione dell'anticipo di accensione al banco.", costo:1.0, tempo:300, effetto:{sblocca:"anticipo"}},
  {id:"volano", ramo:"accensione", nome:"VOLANO GRADUATO", desc:"Passi più fini sull'anticipo. +2% potenza.", costo:1.6, tempo:480, req:"stroboscopica", effetto:{tipo:"potenza", valore:0.02}},
  {id:"bobine", ramo:"accensione", nome:"BOBINE POTENZIATE", desc:"Scintilla più forte e costante. +4% potenza.", costo:2.4, tempo:900, req:"volano", effetto:{tipo:"potenza", valore:0.04}},
  {id:"iridio", ramo:"accensione", nome:"CANDELE ALL'IRIDIO", desc:"Elettrodi fini: dimezza le mancate accensioni. +2% efficienza.", costo:2.0, tempo:720, req:"bobine", effetto:{tipo:"efficienza", valore:0.02}},
  {id:"anticipo-intel", ramo:"accensione", nome:"ANTICIPO INTELLIGENTE", desc:"Controllo attivo del battito in testa. +5% efficienza.", costo:3.6, tempo:1800, req:"iridio", effetto:{tipo:"efficienza", valore:0.05}},
  /* Distribuzione */
  {id:"utensili-fasatura", ramo:"distribuzione", nome:"UTENSILI DI FASATURA", desc:"Sblocca la regolazione della fasatura delle camme al banco.", costo:1.0, tempo:300, effetto:{sblocca:"fasatura"}},
  {id:"camme-sportive", ramo:"distribuzione", nome:"CAMME SPORTIVE", desc:"Alzata e incrocio più generosi. +5% potenza.", costo:1.9, tempo:600, req:"utensili-fasatura", effetto:{tipo:"potenza", valore:0.05}},
  {id:"molle-valvole", ramo:"distribuzione", nome:"MOLLE VALVOLE RINFORZATE", desc:"Niente galleggiamento valvole agli alti regimi. +3% efficienza.", costo:1.5, tempo:480, req:"camme-sportive", effetto:{tipo:"efficienza", valore:0.03}},
  {id:"fasatura-variabile", ramo:"distribuzione", nome:"FASATURA VARIABILE", desc:"Fasatura che segue il regime. +6% potenza.", costo:3.0, tempo:1200, req:"molle-valvole", effetto:{tipo:"potenza", valore:0.06}},
  /* Sovralimentazione */
  {id:"misuratore-boost", ramo:"sovralimentazione", nome:"MISURATORE DI SOVRALIMENTAZIONE", desc:"Pressione misurata e controllata. +4% potenza.", costo:1.1, tempo:360, effetto:{tipo:"potenza", valore:0.04}},
  {id:"turbo-maggiore", ramo:"sovralimentazione", nome:"TURBOCOMPRESSORE MAGGIORATO", desc:"Girante più grande, più spinta. +8% potenza.", costo:2.6, tempo:1080, req:"misuratore-boost", effetto:{tipo:"potenza", valore:0.08}},
  {id:"intercooler-el", ramo:"sovralimentazione", nome:"SCAMBIATORE ELETTRONICO", desc:"Temperatura di ammissione governata. +5% efficienza.", costo:2.2, tempo:900, req:"turbo-maggiore", effetto:{tipo:"efficienza", valore:0.05}},
  {id:"controllo-boost", ramo:"sovralimentazione", nome:"CONTROLLO DI SOVRALIMENTAZIONE", desc:"La centralina gestisce la pressione in autonomia. +6% potenza.", costo:3.4, tempo:1500, req:"intercooler-el", effetto:{tipo:"potenza", valore:0.06}},
  /* Centralina */
  {id:"diagnostica", ramo:"centralina", nome:"DIAGNOSTICA GUASTI", desc:"Il collo di bottiglia è sempre segnalato. +2% efficienza.", costo:0.8, tempo:240, effetto:{tipo:"efficienza", valore:0.02}},
  {id:"limitatore", ramo:"centralina", nome:"LIMITATORE REGOLABILE", desc:"Gestione intelligente del fuori giri. +5% potenza vicino al limite.", costo:1.7, tempo:540, req:"diagnostica", effetto:{tipo:"potenza", valore:0.05}},
  {id:"acqua-metanolo", ramo:"centralina", nome:"ACQUA-METANOLO", desc:"Iniezione di raffreddamento in camera: -battito in testa, +6% efficienza.", costo:2.7, tempo:1200, req:"limitatore", effetto:{tipo:"efficienza", valore:0.06}},
  {id:"mappa-adattiva", ramo:"centralina", nome:"MAPPA ADATTIVA", desc:"La centralina corregge da sola le regolazioni lontane dall'ottimo. +4% potenza.", costo:3.8, tempo:2100, req:"acqua-metanolo", effetto:{tipo:"potenza", valore:0.04}},
  /* Squadra */
  {id:"tecnico", ramo:"squadra", nome:"TECNICO STAGISTA", desc:"Mani in più in officina. -5% tempi di ricerca.", costo:0.5, tempo:180, effetto:{tipo:"tempoRicerca", valore:0.05}},
  {id:"capo", ramo:"squadra", nome:"CAPO OFFICINA", desc:"Processi ordinati e meno sprechi. -5% costi di ricerca.", costo:1.3, tempo:420, req:"tecnico", effetto:{tipo:"costoRicerca", valore:0.05}},
  {id:"assistente", ramo:"squadra", nome:"ASSISTENTE DI LABORATORIO", desc:"Prototipi più rapidi. -8% tempi di ricerca, -3% costi.", costo:2.1, tempo:780, req:"capo", effetto:{tipo:"tempoRicerca", valore:0.08}},
  {id:"turni", ramo:"squadra", nome:"TURNI NOTTURNI", desc:"Il laboratorio non dorme mai. -12% tempi di ricerca.", costo:3.0, tempo:1440, req:"assistente", effetto:{tipo:"tempoRicerca", valore:0.12}}
];

/* ===== Corone dei pistoni (assetto): 8 varianti ===== */
const CORONE = [
  {id:"piatta",    nome:"Piatta",            desc:"Classica e affidabile. Nessun bonus, nessun rischio.", cv:0, eff:0},
  {id:"bombata",   nome:"Bombata",           desc:"+3% potenza, -1% efficienza. Compressione più alta.", cv:0.03, eff:-0.01},
  {id:"concava",   nome:"Concava",           desc:"+2% efficienza, -2% potenza. Mescola meglio.", cv:-0.02, eff:0.02},
  {id:"cupola",    nome:"A cupola",          desc:"+4% potenza, -2% efficienza. Camera più compatta.", cv:0.04, eff:-0.02},
  {id:"leggera",   nome:"Alleggerita",       desc:"+2% potenza ai regimi alti, -1% efficienza.", cv:0.02, eff:-0.01},
  {id:"convalvole",nome:"Con impronte valvole", desc:"+1% potenza, +2% efficienza. Il compromesso furbo.", cv:0.01, eff:0.02},
  {id:"raffrescata",nome:"Canali di raffreddamento", desc:"+3% efficienza, -1% potenza. Pistone più freddo.", cv:-0.01, eff:0.03},
  {id:"sportiva",  nome:"Da competizione",   desc:"+5% potenza, -3% efficienza. Solo per chi vuole il record.", cv:0.05, eff:-0.03}
];

/* Ordini di accensione predefiniti per disposizione */
const ORDINI = {
  mono:      [{id:"uno", nome:"Singolo classico", desc:"Un colpo alla volta, senza compromessi.", cv:0, eff:0}],
  parallelo: [
    {id:"pari", nome:"Accensioni pari (360°)", desc:"Regolare e affidabile.", cv:0, eff:0.01},
    {id:"sfasato", nome:"Accensioni sfasate (180°)", desc:"Più carattere: -1% potenza, +2% efficienza.", cv:-0.01, eff:0.02}
  ],
  V: [
    {id:"incrocio", nome:"Incrocio classico", desc:"Il tradizionale brontolio a V.", cv:0.01, eff:0},
    {id:"piano", nome:"Piano equispaziato", desc:"Accensioni regolari: +2% efficienza, -1% potenza.", cv:-0.01, eff:0.02}
  ],
  boxer:     [{id:"contrapposto", nome:"Contrapposto equilibrato", desc:"Coppie di cilindri opposti: fluidità massima.", cv:0.01, eff:0.01}],
  inline:    [
    {id:"sequenziale", nome:"Sequenziale", desc:"L'ordine naturale dei cilindri.", cv:0, eff:0.01},
    {id:"incrociato", nome:"Incrociato", desc:"Sequenza alternata: coppia più pronta.", cv:0.02, eff:-0.01}
  ],
  radiale:   [
    {id:"ordinario", nome:"Ordine ordinario", desc:"Scoppio che salta un cilindro: il classico dei radiali.", cv:0.01, eff:0},
    {id:"doppio", nome:"Doppia stella", desc:"Suono più pieno: +2% potenza, -1% efficienza.", cv:0.02, eff:-0.01}
  ],
  W:         [{id:"multiplo", nome:"Multiplo coordinato", desc:"Quattro file coordinate in un unico blocco.", cv:0.02, eff:0}]
};

/* ===== Rivali del banco gara ===== */
const RIVALI = [
  {nome:"GINO", tipo:"TOSAERBA 50", frasi:["Bel colore. E i cavalli dove sono?","Il mio tosaerba fuma meno del tuo!"]},
  {nome:"BRUNO", tipo:"CICLOMOTORE", frasi:["Ho tarato tutto ieri sera. A occhio.","Senti come canta... o è il mio aspirapolvere?"]},
  {nome:"CLELIA", tipo:"MOTOCROSS 125", frasi:["In pista non mi prendi, in officina forse.","Ho più coppia io che tutto il tuo quartiere!"]},
  {nome:"OTELLO", tipo:"BICILINDRICO NEVE", frasi:["A -30 gradi parto al primo colpo. Tu?","La neve non perdona. Io nemmeno."]},
  {nome:"FABIA", tipo:"V-TWIN 750", frasi:["Due cilindri, zero pietà.","Il mio scarico è una dichiarazione di guerra."]},
  {nome:"RENATO", tipo:"QUATTRO IN LINEA", frasi:["Quattro cilindri e una sola promessa.","A 12.000 giri piango dalla gioia."]},
  {nome:"SILVIA", tipo:"SEI IN LINEA", frasi:["Liscio come la seta. E veloce come il vento.","Il mio sei in linea è un orologio svizzero."]},
  {nome:"MARCO", tipo:"V8 5.0", frasi:["Otto cilindri: contali pure, sono tutti veri.","Il brontolio? È musica per le mie orecchie."]},
  {nome:"ADA", tipo:"RADIALE-7", frasi:["Sette stelle e un solo motore.","In cielo ci andavo io, non tu!"]},
  {nome:"TEO", tipo:"V12 6.0", frasi:["Dodici cilindri: la classe non si compra.","Velluto ai bassi, urlo in alto."]},
  {nome:"LUCA", tipo:"W16 8.0", frasi:["Sedici cilindri. Ripeti pure: se-di-ci.","Ho più cilindri che denti in bocca."]},
  {nome:"NONNO PIERO", tipo:"CEPPO-28", frasi:["Ventotto cilindri, ragazzo mio. Ventotto.","Ci faccio colazione, con questi 71 litri."]}
];
const LEGHE = ["ESORDIENTI","BRONZO","ARGENTO","ORO","PLATINO","DIAMANTE","MAESTRO","LEGENDA"];

/* ===== Carte collezionabili: 56 in 5 rarità =====
   Ogni carta posseduta aggiunge un bonus permanente (per copia: +1%, con rendimento decrescente). */
const RARITA = [
  {id:"comune",     nome:"Comune",     colore:"#7fb7d9", icona:"🔩"},
  {id:"rara",       nome:"Rara",       colore:"#55c7f5", icona:"💧"},
  {id:"epica",      nome:"Epica",      colore:"#c07cff", icona:"⚙"},
  {id:"leggendaria",nome:"Leggendaria",colore:"#ffb84d", icona:"🏆"},
  {id:"mitica",     nome:"Mitica",     colore:"#ff6b9d", icona:"🌟"}
];
function carta(id, nome, icona, effettoId, effettoNome, valore) {
  return {id, nome, icona, effettoId, effettoNome, valore};
}
const CARTE = [
  /* Comuni (20) */
  carta("c01","OLIO SEMISINTETICO","🛢","reddito","Reddito",0.01),
  carta("c02","FILTRO OLIO DI SERIE","🔧","efficienza","Efficienza",0.01),
  carta("c03","GUARNIZIONE NUOVA","🧻","potenza","Potenza",0.01),
  carta("c04","SPAZZOLA METALLICA","🪥","potenza","Potenza",0.01),
  carta("c05","GRASSO MULTIUSO","🧴","reddito","Reddito",0.01),
  carta("c06","CANDELA DI SCORTA","✨","potenza","Potenza",0.01),
  carta("c07","MANOPOLA USURATA","🎛","efficienza","Efficienza",0.01),
  carta("c08","CHIAVE INGLESE","🔩","reddito","Reddito",0.01),
  carta("c09","PANNOLINO DA BANCO","🧽","efficienza","Efficienza",0.01),
  carta("c10","VITE DI RICAMBIO","🌀","potenza","Potenza",0.01),
  carta("c11","TAPPO DEL RADIATORE","🎚","efficienza","Efficienza",0.01),
  carta("c12","FASCETTA STRETTA","〰","reddito","Reddito",0.01),
  carta("c13","LUCIDANTE PER CROMATURE","💎","potenza","Potenza",0.01),
  carta("c14","MANUALE DEL 1974","📖","efficienza","Efficienza",0.01),
  carta("c15","CALAMITA PICK-UP","🧲","reddito","Reddito",0.01),
  carta("c16","SPRAY SGRIPPANTE","💨","potenza","Potenza",0.01),
  carta("c17","STRACCIO VERDE","🟩","efficienza","Efficienza",0.01),
  carta("c18","ADESIVO DA PARABREZZA","🏷","reddito","Reddito",0.01),
  carta("c19","FUSIBILE DI SCORTA","🔌","potenza","Potenza",0.01),
  carta("c20","CAFFÈ DEL MATTINO","☕","reddito","Reddito",0.01),
  /* Rare (14) */
  carta("r01","OLIO 100% SINTETICO","🛢","reddito","Reddito",0.02),
  carta("r02","FILTRO ARIA SPORTIVO","🌬","potenza","Potenza",0.02),
  carta("r03","CANDELE AL PLATINO","✨","potenza","Potenza",0.02),
  carta("r04","MECCANICO PREPARATO","👨‍🔧","efficienza","Efficienza",0.02),
  carta("r05","DINAMOMETRICA PRECISA","🎚","efficienza","Efficienza",0.02),
  carta("r06","SCARICO FREEBLOW","💨","potenza","Potenza",0.02),
  carta("r07","RADIATORE MAGGIORATO","❄","efficienza","Efficienza",0.02),
  carta("r08","BOBINA AD ALTA ENERGIA","⚡","potenza","Potenza",0.02),
  carta("r09","TECNICO DEI CARBURATORI","🧑‍🔧","reddito","Reddito",0.02),
  carta("r10","VENTOLA ELETTRICA","🌀","efficienza","Efficienza",0.02),
  carta("r11","SONDA LAMBDA NUOVA","📡","potenza","Potenza",0.02),
  carta("r12","CINGHIA NUOVA","➰","reddito","Reddito",0.02),
  carta("r13","ADDITIVO ANTIATTRITO","🧪","efficienza","Efficienza",0.02),
  carta("r14","MEMBRO DEL CLUB MOTO","🏍","reddito","Reddito",0.02),
  /* Epiche (10) */
  carta("e01","PISTONI FORGIATI","⚙","potenza","Potenza",0.03),
  carta("e02","ALBERO A CAMME SPORTIVO","🥖","potenza","Potenza",0.03),
  carta("e03","TURBINA BILANCIATA","🌀","potenza","Potenza",0.03),
  carta("e04","CENTRALINA PROGRAMMABILE","💻","efficienza","Efficienza",0.03),
  carta("e05","COLLETTORE LUCIDATO","✨","efficienza","Efficienza",0.03),
  carta("e06","CAMPIONE DI REGOLAZIONE","🏅","reddito","Reddito",0.03),
  carta("e07","INIEZIONE SEQUENZIALE","💉","potenza","Potenza",0.03),
  carta("e08","SCAMBIATORE MAGGIORATO","❄","efficienza","Efficienza",0.03),
  carta("e09","COSTRUTTORE DI MOTORI","🏭","reddito","Reddito",0.03),
  carta("e10","VERNICIATURA SPECIALE","🎨","reddito","Reddito",0.03),
  /* Leggendarie (8) */
  carta("l01","TESTATA SPECIALE","🏎","potenza","Potenza",0.05),
  carta("l02","BANCATA PROTOTIPO","🏁","potenza","Potenza",0.05),
  carta("l03","MAPPA DA CORSA","🗺","efficienza","Efficienza",0.05),
  carta("l04","SCARICO TITANIO","💎","potenza","Potenza",0.05),
  carta("l05","TEAM DA COMPETIZIONE","🏆","reddito","Reddito",0.04),
  carta("l06","LUBRIFICANTE ESTREMO","🧪","efficienza","Efficienza",0.05),
  carta("l07","ALBERO MOTORE BILANCIATO","🎡","potenza","Potenza",0.04),
  carta("l08","GRUPPO TERMICO RACING","🔥","reddito","Reddito",0.05),
  /* Mitiche (4) */
  carta("m01","IL MOTORE PERFETTO","🌟","potenza","Potenza",0.08),
  carta("m02","LA FIRMA DEL MAESTRO","✍","efficienza","Efficienza",0.08),
  carta("m03","BANCO LEGGENDARIO","👑","reddito","Reddito",0.08),
  carta("m04","PROGETTO SEGRETO","🔮","potenza","Potenza",0.06)
];
/* assegna rarità per prefisso identificativo */
CARTE.forEach(c => {
  const p = c.id[0];
  c.rarita = p==="c" ? "comune" : p==="r" ? "rara" : p==="e" ? "epica" : p==="l" ? "leggendaria" : "mitica";
});

/* ===== Casse ===== */
const CASSE = [
  {id:"base", nome:"BASE", sottotitolo:"Cassa degli attrezzi", icona:"🧰", chiave:"grigia",
   probabilita:{comune:68, rara:24, epica:6, leggendaria:1.8, mitica:0.2},
   garanzia:{rarita:"epica", dopo:10, etichetta:"EPICA"}, cartePerApertura:2,
   costoChiave:1, costoValuta:"soldi", descrizione:"Contiene 2 carte. Garantisce almeno una carta EPICA ogni 10 aperture."},
  {id:"premium", nome:"PREMIUM", sottotitolo:"Cassettiera del capo", icona:"🗄", chiave:"viola",
   probabilita:{comune:34, rara:38, epica:20, leggendaria:6, mitica:2},
   garanzia:{rarita:"leggendaria", dopo:20, etichetta:"LEGENDARIA"}, garanziaDue:{rarita:"epica", dopo:10, etichetta:"EPICA"}, cartePerApertura:3,
   costoChiave:1, costoValuta:"soldi", descrizione:"Contiene 3 carte. Garantisce EPICA ogni 10 e LEGENDARIA ogni 20 aperture."},
  {id:"suprema", nome:"SUPREMA", sottotitolo:"Cassaforte dell'officina", icona:"🔐", chiave:"oro",
   probabilita:{comune:8, rara:30, epica:38, leggendaria:17, mitica:7},
   garanzia:{rarita:"mitica", dopo:25, etichetta:"MITICA"}, cartePerApertura:4,
   costoChiave:1, costoValuta:"gemme", descrizione:"Contiene 4 carte. Garantisce una MITICA entro 25 aperture."}
];

/* ===== Obiettivi giornalieri (definizione) ===== */
const OBIETTIVI = [
  {id:"giri",     nome:"Fai salire di giri il motore",   icona:"🌪",  traguardo:30,  unita:"secondi", premi:{gemme:15, chiaveGrigia:1}},
  {id:"componenti", nome:"Migliora 5 componenti",        icona:"🔧", traguardo:5,   unita:"migliorie", premi:{gemme:20}},
  {id:"gare",     nome:"Vinci 3 gare al banco",          icona:"🏁", traguardo:3,   unita:"vittorie", premi:{gemme:25, chiaveViola:1}},
  {id:"casse",    nome:"Apri 2 casse",                   icona:"🧰", traguardo:2,   unita:"aperture", premi:{gemme:15}}
];

/* Giorni di calendario premi giornalieri (7 giorni rotanti) */
const PREMI_CALENDARIO = [
  {gemme:20, chiaveGrigia:1},
  {gemme:35},
  {chiaveViola:1, gemme:15},
  {gemme:50},
  {chiaveGrigia:2, gemme:25},
  {chiaveOro:1, gemme:40},
  {gemme:150, chiaveViola:1, chiaveOro:1}
];

/* Livelli del Pass Stagione: ricompense gratuite per livello */
const PASS_LIVELLI = [
  {gemme:25},                    /* 1 */
  {chiaveGrigia:2},              /* 2 */
  {gemme:40},                    /* 3 */
  {chiaveViola:1},               /* 4 */
  {gemme:60, chiaveGrigia:1},    /* 5 */
  {gemme:80},                    /* 6 */
  {chiaveOro:1},                 /* 7 */
  {gemme:110},                   /* 8 */
  {chiaveViola:2, gemme:50},     /* 9 */
  {gemme:250, chiaveOro:1}       /* 10 */
];



/* EXPORT MODULO */
export { DISPOSIZIONI, MOTORI, GRUPPI, componentiPerMotore, ETICHETTE_COLLO, RAMI, RICERCHE, CORONE, ORDINI, RIVALI, LEGHE, RARITA, CARTE, CASSE, OBIETTIVI, PREMI_CALENDARIO, PASS_LIVELLI };
