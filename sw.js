const CACHE_NAME = "moonlight-v4";

const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon.png",

  "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css",
  "https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700;800&family=Great+Vibes&display=swap"
];

// Install
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

// Activate
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// Fetch
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || !request.url.startsWith("http")) return;

  // Live database and login traffic must never be cached
  const host = new URL(request.url).hostname;
  if (["firestore.googleapis.com", "identitytoolkit.googleapis.com", "securetoken.googleapis.com"].includes(host)) return;

  const save = (response) => {
    if (response.ok || response.type === "opaque") {
      const clone = response.clone();
      caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
    }
    return response;
  };

  // Pages: network first so updates reach customers, cache when offline
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(save)
        .catch(() => caches.match(request).then((r) => r || caches.match("./index.html")))
    );
    return;
  }

  // Other files: cache first
  event.respondWith(
    caches.match(request).then((r) => r || fetch(request).then(save))
  );
});
