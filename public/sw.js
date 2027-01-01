// Shows Luffillion's reminders. It does nothing else: no page or file ever goes through it.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("push", (e) => {
  let d = {}; try { d = e.data.json(); } catch { /* an empty nudge */ }
  e.waitUntil(self.registration.showNotification(d.title || "Luffillion", { body: d.body || "", tag: d.tag, icon: "/icons/icon-192.png", badge: "/icons/badge-96.png", data: { url: d.url || "/" } }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close(); const to = new URL((e.notification.data && e.notification.data.url) || "/", self.location.origin); if (to.origin !== self.location.origin) return;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((L) => { const at = L.find((c) => new URL(c.url).pathname === to.pathname); return at ? at.focus() : self.clients.openWindow(to.href); }));
});
