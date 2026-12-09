const CACHE = "pmi-rechnungen-v3";
const APP_SHELL = ["./", "./index.html", "./style.css", "./app.js", "./manifest.json"];
const ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./app.js",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  const isAppShell = url.origin === location.origin &&
    APP_SHELL.some((p) => url.pathname.endsWith(p.replace("./", "")) || url.pathname === "/" + p.replace("./", ""));

  if (isAppShell) {
    // App-Shell (HTML/JS/CSS/Manifest): immer zuerst das Netz versuchen, damit
    // Updates sofort beim naechsten Oeffnen ankommen - Cache nur als
    // Offline-Fallback, nie als "stale" Vorschau einer veralteten Version.
    event.respondWith(
      fetch(event.request, { cache: "no-store" }) // Browser-HTTP-Cache bewusst umgehen,
      // sonst liefert z.B. GitHub Pages' Cache-Control-Header eine veraltete
      // Version, obwohl der Service Worker selbst "netzwerk-zuerst" versucht.
        .then((resp) => {
          if (resp && resp.ok) {
            const copy = resp.clone();
            caches.open(CACHE).then((cache) => cache.put(event.request, copy));
          }
          return resp;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const network = fetch(event.request)
        .then((resp) => {
          if (resp && resp.ok) {
            const copy = resp.clone();
            caches.open(CACHE).then((cache) => cache.put(event.request, copy));
          }
          return resp;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
