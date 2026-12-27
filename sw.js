/* 스텔 노트 (StelNote) — sw.js
   홈 화면 앱(PWA)용 Service Worker.
   같은 사이트의 정적 파일만 캐시하고, 로그인·기록 API(stelnote-auth · /api/*)는
   캐시하지 않고 항상 네트워크로 보낸다. */

const VERSION = "20261228b"; // HTML의 CSS·JS ?v=와 함께 갱신
const CACHE = "stelnote-static-" + VERSION;
const PRECACHE = [
  "./",
  "index.html",
  "live.html",
  "records.html",
  "updates.html",
  "offline.html",
  "manifest.webmanifest",
  "assets/css/style.css",
  "assets/js/data.js",
  "assets/js/i18n.js",
  "assets/js/chrome.js",
  "assets/js/admin.js",
  "assets/js/player.js",
  "assets/js/app.js",
  "assets/js/live.js",
  "assets/js/records.js",
  "assets/js/stars.js",
  "assets/js/broadcasts.js",
  "assets/js/search.js",
  "assets/js/updates.js",
  "assets/img/icon-192.png",
  "assets/img/icon-512.png",
  "assets/img/icon-512-maskable.png",
  "assets/img/apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then(async (cache) => {
    await Promise.all(PRECACHE.map(async (path) => {
      const url = /\.(css|js)$/.test(path) ? path + "?v=" + VERSION : path;
      try {
        const res = await fetch(new Request(url, { cache: "reload" }));
        if (!storable(res)) throw new Error("Precache failed: " + path);
        await cache.put(url, res);
      } catch (error) {
        // 선택 아이콘 외에 핵심 파일이 빠지면 기존 워커를 유지한다.
        if (!path.startsWith("assets/img/")) throw error;
      }
    }));
    await self.skipWaiting();
  }));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((key) => key.indexOf("stelnote-static-") === 0 && key !== CACHE)
        .map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

function storable(res) {
  if (!res || !res.ok || res.type === "opaque" || res.type === "opaqueredirect") return false;
  const cc = res.headers.get("cache-control") || "";
  return !/(no-store|private)/i.test(cc);
}

async function networkFirst(req, key) {
  const cache = await caches.open(CACHE).catch(() => null);
  let res;
  try {
    res = await fetch(req, { cache: "no-cache" });
  } catch (e) { /* 연결 실패 시 아래에서 캐시를 확인한다. */ }
  if (res && res.status < 500) {
    if (cache && storable(res)) await cache.put(key, res.clone()).catch(() => {});
    return res;
  }
  if (cache) {
    const hit = await cache.match(key).catch(() => null);
    if (hit) return hit;
    if (req.mode === "navigate") {
      const offline = await cache.match("offline.html").catch(() => null);
      if (offline) return offline;
    }
  }
  return res || new Response("Offline", { status: 503 });
}

function staleWhileRevalidate(event, req) {
  const cache = caches.open(CACHE).catch(() => null);
  const update = fetch(req).then(async (res) => {
    const store = await cache;
    if (store && storable(res)) await store.put(req, res.clone()).catch(() => {});
    return res;
  }).catch(() => null);
  event.waitUntil(update.then(() => {}));
  return cache.then(async (store) => {
    const hit = store && await store.match(req).catch(() => null);
    return hit || await update || new Response("", { status: 504 });
  });
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || req.cache === "no-store") return;
  const url = new URL(req.url);
  const scope = self.registration.scope;
  if (!url.href.startsWith(scope) || url.pathname.includes("/api/")) return;
  const path = url.href.slice(scope.length).split("?")[0];
  const page = path === "" || (PRECACHE.includes(path) && path.endsWith(".html"));
  if (page || path === "assets/data/broadcasts.json") {
    // 정적 문서의 표시 옵션과 방송 기록의 10분 버킷은 캐시 키에서만 뺀다.
    event.respondWith(networkFirst(req, scope + path));
  } else if (PRECACHE.includes(path) && /\.(css|js)$/.test(path)) {
    event.respondWith(networkFirst(req, req));
  } else if (path === "manifest.webmanifest" || path.startsWith("assets/img/")) {
    event.respondWith(staleWhileRevalidate(event, req));
  } else if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(async () =>
      (await caches.open(CACHE).then((c) => c.match("offline.html")).catch(() => null))
      || new Response("Offline", { status: 503 })));
  }
});

/* 방송 알림을 누르면 라이브 페이지의 ON AIR 칸으로 이동한다. */
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || "live.html#onair";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      const here = list.find((c) => c.url.indexOf(self.registration.scope) === 0);
      if (here) {
        here.navigate(self.registration.scope + target).catch(() => {});
        return here.focus().catch(() => {});
      }
      return self.clients.openWindow(self.registration.scope + target);
    })
  );
});
