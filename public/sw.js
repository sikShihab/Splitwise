self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") {
    return;
  }

  event.respondWith(
    caches.open("fairshare-v1").then(async (cache) => {
      try {
        const response = await fetch(event.request);
        if (event.request.url.startsWith(self.location.origin) && response.ok) {
          cache.put(event.request, response.clone());
        }
        return response;
      } catch {
        const cached = await cache.match(event.request);
        if (cached) {
          return cached;
        }
        const fallback = await cache.match("/");
        return fallback ?? Response.error();
      }
    }),
  );
});
