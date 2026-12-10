/* Service Worker — Motori Idle (offline-first) */
const CACHE = "motori-idle-v1";
const ASSETS = [
  "./",
  "./index.html",
  "./css/style.css",
  "./js/main.js",
  "./js/dati.js",
  "./js/stato.js",
  "./js/calcolo.js",
  "./js/util.js",
  "./js/audio.js",
  "./js/disegno.js",
  "./js/comuni.js",
  "./js/schermo-motore.js",
  "./js/schermo-casse.js",
  "./js/schermo-ricerca.js",
  "./js/schermo-collezione.js",
  "./js/schermo-banco-gara.js",
  "./js/schermo-banco-regolazione.js",
  "./js/schermo-banco-assetto.js",
  "./js/navigazione.js",
  "./manifest.webmanifest"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  // Solo same-origin
  if (url.origin !== location.origin) return;
  e.respondWith(
    caches.match(e.request).then(cached => cached || fetch(e.request).then(resp => {
      // Cache dinamico per richieste future (opzionale)
      if (resp.ok && e.request.method === "GET") {
        const copy = resp.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
      }
      return resp;
    }).catch(() => cached))
  );
});