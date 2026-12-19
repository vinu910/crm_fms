const CACHE_NAME = "crm-fms-shell-v1";
const APP_SHELL = [
  "/crm_fms/",
  "/crm_fms/manifest.json",
  "/crm_fms/icon-192.png",
  "/crm_fms/icon-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("crm-fms-") && key !== CACHE_NAME)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);

  // Never cache Supabase, Google Apps Script, or other API/data requests.
  if (url.origin !== self.location.origin || event.request.method !== "GET") return;

  // Network-first for the app page so GitHub updates appear; use cached shell if offline.
  if (url.pathname === "/crm_fms/" || url.pathname === "/crm_fms/index.html") {
    event.respondWith((async () => {
      try {
        const response = await fetch(event.request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put("/crm_fms/", response.clone());
        }
        return response;
      } catch {
        return (await caches.match("/crm_fms/")) || Response.error();
      }
    })());
  }
});
