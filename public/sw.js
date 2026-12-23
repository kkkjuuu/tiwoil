const pages = [
  "/",
  "/study",
  "/exam",
  "/progress",
  "/boss",
  "/listen",
  "/review",
  "/tutor",
  "/cheat-sheet",
];
const prefix = "tiwtan-";
self.addEventListener("install", (e) => e.waitUntil(self.skipWaiting()));
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
async function sync() {
  const version = await fetch("/study", {
    cache: "no-store",
    credentials: "omit",
  });
  if (!version.ok) throw Error();
  const current = await version.clone().text();
  const old = await caches.match("/study");
  if (old && current === (await old.text())) return true;
  const docs = await Promise.all(
    pages.map((p) =>
      p === "/study"
        ? version
        : fetch(p, { cache: "no-store", credentials: "omit" }),
    ),
  );
  const html = await Promise.all(
    docs.map((r) => {
      if (!r.ok) throw Error();
      return r.clone().text();
    }),
  );
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(html.join("")),
  );
  const name = prefix + Array.from(new Uint8Array(hash)).join("-");
  const files = new Set(["/hero.svg"]);
  for (const h of html)
    for (const m of h.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g))
      files.add(m[1].replaceAll("&amp;", "&"));
  for (const f of files)
    if (f.includes(".css")) {
      const css = await (await fetch(f)).text();
      for (const m of css.matchAll(/url\(["']?([^"')]+\.woff2)["']?\)/g))
        files.add(new URL(m[1], location.origin + f).pathname);
    }
  const cache = await caches.open(name);
  if (!(await cache.match("/"))) {
    await cache.addAll([...files]);
    for (let i = pages.length - 1; i >= 0; i--)
      await cache.put(pages[i], docs[i]);
  }
  for (const k of await caches.keys())
    if (k.startsWith(prefix) && k !== name) await caches.delete(k);
  return true;
}
let job;
self.addEventListener("message", (e) => {
  if (e.data === "sync")
    e.waitUntil(
      (job ??= sync().finally(() => (job = null))).then(
        () => e.ports[0].postMessage(true),
        async () => e.ports[0].postMessage(!!(await caches.match("/study"))),
      ),
    );
});
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || e.request.method !== "GET") return;
  if (e.request.mode === "navigate" && pages.includes(u.pathname))
    e.respondWith(fetch(e.request).catch(() => caches.match(u.pathname)));
  else if (
    u.pathname.startsWith("/_next/static/") ||
    u.pathname === "/hero.svg"
  )
    e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
});
