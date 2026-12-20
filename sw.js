/* ASAX EVENTS service worker: offline shell, fast repeat visits, never touches payments or the API. */
const V = "asax-events-v3";
const SHELL = ["./", "offline.html", "manifest.webmanifest", "favicon.svg", "logo-mark.svg", "icons/icon-192.png", "icons/icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(V)
      .then(c => Promise.all(SHELL.map(u => c.add(new Request(u, { cache: "reload" })).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", e => { if (e.data === "SKIP_WAITING") self.skipWaiting(); });

const NET_ONLY = ["script.google.com", "script.googleusercontent.com", "googleusercontent.com", "paystack.co", "js.paystack.co", "api.paystack.co", "safaricom.co.ke", "accounts.asax.co.ke"];

self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (NET_ONLY.some(h => u.hostname === h || u.hostname.endsWith("." + h))) return;

  if (r.mode === "navigate") {
    e.respondWith(
      fetch(r).then(res => {
        if (res && res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put("./", cp)); }
        return res;
      }).catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match("./")).then(m => m || caches.match("offline.html")))
    );
    return;
  }

  e.respondWith(
    caches.match(r).then(hit => {
      const net = fetch(r).then(res => {
        if (res && (res.status === 200 || res.type === "opaque")) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
