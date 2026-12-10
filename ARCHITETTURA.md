# Architettura — Motori Idle: Officina & Banco Prova

App statica in italiano, nessun framework e nessuna dipendenza di build.
Entry point: `index.html` → `js/main.js` (modulo ES).

## Struttura dei moduli (`js/`)

| File | Responsabilità |
|---|---|
| `dati.js` | Dati puri: 24 motori, componenti, ricerche, carte, casse, corone, rivali, leghe |
| `util.js` | Formattazione numeri (€, K/M/B/AA…), clamp, gauss, helper DOM |
| `stato.js` | Stato di gioco `S`, salvataggio `localStorage`, migrazioni di versione, definizioni derivate (`defMotore`, livelli, regolazione, assetto) |
| `calcolo.js` | Core di simulazione deterministico: `calcolaMotore(i)` è l'unica fonte di verità per CV, efficienza, reddito, mancate accensioni, collo di bottiglia e punteggio banco |
| `audio.js` | Motore audio sintetizzato (WebAudio): nota dai giri, filtro, rumore |
| `disegno.js` | Disegno canvas del motore secondo la disposizione (in linea, V, boxer, radiale, W…) |
| `comuni.js` | Intestazione HUD, modali, toast, ricompense, obiettivi giornalieri, pass, ruota |
| `schermo-motore.js` | Simulazione tempo reale, pedale di accelerazione, negozio componenti, certificazione, prestigio |
| `schermo-casse.js` | Cas aperture con probabilità/pity, collezione carte, video simulato, negozio |
| `schermo-ricerca.js` | Laboratorio: 26 progetti, 6 rami, 3 banchi con timer |
| `schermo-collezione.js` | Scala dei 24 motori, stelle, ricostruzione |
| `schermo-banco-gara.js` | Gara con cambi marcia, rivali, leghe, tentativi |
| `schermo-banco-regolazione.js` | Regolazione miscela/anticipo/fasatura con curve |
| `schermo-banco-assetto.js` | Corona del pistone e ordine di accensione |
| `navigazione.js` | Le 5 schermate: CASSE, RICERCA, MOTORE, COLLEZIONE, BANCO |
| `main.js` | Avvio, loop `requestAnimationFrame`, guadagni offline |

## Come avviare

I moduli ES richiedono un server statico (su `file://` il browser blocca gli import):

```
npx serve .
```
poi aprire l'URL mostrato (es. `http://localhost:3000`), oppure `python -m http.server 8000`.

Nella preview integrata di OpenCode l'app si apre direttamente.

## Test

```
npm test
```
esegue `test/calcolo.test.mjs`: verifica headless che tutti i 24 motori calcolino valori validi, che i potenziamenti aumentino la potenza e che il primo motore sia certificabile al massimo.

## Salvataggio

`localStorage`, chiave `motori-idle-it-v1`, versione in `stato.js` (`VERSIONE_ATTUALE`).
Per cambiare struttura: aggiungere una voce a `MIGRAZIONI` in `stato.js`.

## Note per modifiche future

- Ogni schermata dipende dai moduli condivisi (`stato`, `calcolo`, `comuni`, `util`, `dati`): non duplicare calcoli nelle schermate, usare sempre `calcolaMotore(i)`.
- `premuto`/timer di simulazione vivono in `schermo-motore.js`: il pedale va collegato lì (`collegaPedale`), non in `main.js`.
- Il monolite precedente (`app.js`) è conservato come backup fuori dal progetto e non viene più usato.
