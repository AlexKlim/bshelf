const CACHE = "bshelf-shell-__BUILD__";
const SERVER_PATHS = /^\/(api|oauth|mcp|up|\.well-known)(\/|$)/;
// The build replaces the empty list with every emitted chunk, so lazy screens open offline after the first visit.
const ASSETS = /* __ASSETS__ */ [];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => Promise.all([cache.add("/"), ...ASSETS.map((url) => cache.add(url).catch(() => {}))]))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

function cacheable(request, response) {
  if (!response.ok || /no-store/i.test(response.headers.get("Cache-Control") ?? "")) return false;
  return request.mode !== "navigate" || (response.headers.get("Content-Type") ?? "").startsWith("text/html");
}

// Network first so a deploy is picked up immediately; the cache only covers offline launches.
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || SERVER_PATHS.test(url.pathname)) return;

  const key = request.mode === "navigate" ? "/" : request;
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (cacheable(request, response)) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(key, copy));
        }
        return response;
      })
      .catch(() => caches.match(key))
  );
});

// Windows 11 Widgets board (manifest "widgets"): the Now shelf as an Adaptive Card.
// Hosts without widget support never fire these events and have no self.widgets.
const SIGNED_OUT = {
  count: 0,
  books: [],
  up_next: [],
  labels: { title: "Book Shelf", count: "", empty: "Sign in to Book Shelf to see your shelf.", up_next: "", open: "Open" },
};

async function renderWidget(definition) {
  const template = await (await fetch(definition.msAcTemplate)).text();
  const response = await fetch(definition.data, { credentials: "same-origin", headers: { Accept: "application/json" } });
  const data = response.ok ? await response.text() : JSON.stringify(SIGNED_OUT);
  await self.widgets.updateByTag(definition.tag, { template, data });
}

async function renderAllWidgets() {
  if (!self.widgets) return;
  const installed = await self.widgets.matchAll({ installed: true });
  const definitions = new Map(installed.map((widget) => [widget.definition.tag, widget.definition]));
  await Promise.all([...definitions.values()].map(renderWidget));
}

self.addEventListener("widgetinstall", (event) => {
  const { definition } = event.widget;
  event.waitUntil(
    Promise.all([
      renderWidget(definition),
      self.registration.periodicSync?.register(definition.tag, { minInterval: definition.update * 1000 }).catch(() => {}),
    ])
  );
});

self.addEventListener("widgetresume", (event) => event.waitUntil(renderWidget(event.widget.definition)));

self.addEventListener("widgetuninstall", (event) => {
  event.waitUntil(self.registration.periodicSync?.unregister(event.widget.definition.tag).catch(() => {}) ?? Promise.resolve());
});

self.addEventListener("widgetclick", (event) => {
  if (event.action === "open") event.waitUntil(self.clients.openWindow("/"));
});

self.addEventListener("periodicsync", (event) => {
  if (event.tag === "now-shelf") event.waitUntil(renderAllWidgets());
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "widgets:refresh") event.waitUntil?.(renderAllWidgets());
});
