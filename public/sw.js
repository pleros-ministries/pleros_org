// Keeps Pleros installable. No push: notifications wait for the mobile app (user, 14 December 2026).
self.addEventListener("fetch", (event) => {
  event.respondWith(fetch(event.request));
});
