const VERSION = "v8";
const CACHE = `sevin-${VERSION}`;
const CORE = [
  "./",
  "index.html",
  "config.json",
  "manifest.webmanifest",
  "assets/style.css",
  "assets/app.js",
  "assets/qr-code.svg",
  "assets/Vazirmatn-Regular.woff2",
  "assets/Vazirmatn-Medium.woff2",
  "assets/Vazirmatn-Bold.woff2",
  "assets/Vazirmatn-ExtraBold.woff2",
  "assets/gallery/sevin-01.webp",
  "assets/gallery/sevin-02.jpg",
  "assets/gallery/sevin-03.jpg",
  "assets/gallery/sevin-04.jpg",
  "assets/gallery/sevin-05.webp",
  "assets/gallery/sevin-06.jpg",
  "assets/gallery/sevin-07.jpg",
  "assets/gallery/sevin-08.jpg",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/apple-touch-icon.png",
  "assets/logo.png",
  "assets/social/bale.png",
  "assets/social/rubika.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.all(CORE.map((url) => cache.add(url).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== location.origin) return;
  const isDocument = url.pathname.endsWith("config.json") || url.pathname.endsWith("index.html") || url.pathname.endsWith("/");

  if (isDocument) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match(request).then((hit) => hit || caches.match("index.html")))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((hit) => {
      const network = fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => hit);
      return hit || network;
    })
  );
});
