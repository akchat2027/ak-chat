const CACHE_NAME = "ak-chat-v2";

const APP_FILES = [
"./",
"./index.html",
"./style.css",
"./app.js",
"./manifest.json"
];

// Install
self.addEventListener("install", (event) => {
event.waitUntil(
caches.open(CACHE_NAME).then(async (cache) => {
await cache.addAll(APP_FILES);
})
);

self.skipWaiting();
});

// Activate
self.addEventListener("activate", (event) => {
event.waitUntil(
caches.keys().then((cacheNames) => {
return Promise.all(
cacheNames
.filter((name) => name !== CACHE_NAME)
.map((name) => caches.delete(name))
);
})
);

self.clients.claim();
});

// Fetch
self.addEventListener("fetch", (event) => {
const request = event.request;
const url = new URL(request.url);

// Never cache AI API requests
if (
request.method !== "GET" ||
url.pathname.includes("/api/")
) {
return;
}

// Network first for app files
if (url.origin === self.location.origin) {
event.respondWith(
fetch(request)
.then((response) => {
if (response.ok) {
const copy = response.clone();

        caches.open(CACHE_NAME).then((cache) => {
          cache.put(request, copy);
        });
      }

      return response;
    })
    .catch(async () => {
      const cached = await caches.match(request);

      return cached || new Response(
        "You are offline. Please connect to the internet.",
        {
          status: 503,
          headers: {
            "Content-Type": "text/plain"
          }
        }
      );
    })
);

}
});