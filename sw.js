/* 스텔 노트 (StelNote) — sw.js
   홈 화면 앱(PWA)용 Service Worker.
   같은 사이트의 정적 파일만 캐시하고, 로그인·기록 API(stelnote-auth · /api/*)는
   캐시하지 않고 항상 네트워크로 보낸다. */

const VERSION = "1.7.9f";
const CACHE = "stelnote-static-" + VERSION;
const PRECACHE = [
  "./",
  "index.html",
  "live.html",
  "records.html",
  "terms.html",
  "multiview.html",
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
  "assets/js/terms.js",
  "assets/js/stars.js",
  "assets/js/glossary.js",
  "assets/js/broadcasts.js",
  "assets/js/multiview.js",
  "assets/js/search.js",
  "assets/js/updates.js",
  "assets/img/icon-192.png",
  "assets/img/icon-512.png",
  "assets/img/apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.all(PRECACHE.map((url) =>
        fetch(new Request(url, { cache: "reload" }))
          .then((res) => (res && res.ok ? cache.put(url, res) : null))
          .catch(() => null)
      )))
      .then(() => self.skipWaiting())
  );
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

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    // 배포 직후에도 예전 파일이 남지 않게, 캐시에 있는 사본 대신 서버에 새로 물어본다.
    const res = await fetch(req, { cache: "no-cache" });
    if (storable(res)) cache.put(req, res.clone());
    return res;
  } catch (e) {
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    if (req.mode === "navigate") {
      // 캐시된 화면이 없으면 브라우저 기본 에러 페이지 대신 오프라인 안내를 보여 준다.
      const offline = await cache.match("offline.html");
      if (offline) return offline;
    }
    const shell = await cache.match("index.html");
    if (shell) return shell;
    return new Response("오프라인 상태예요. 연결을 확인하고 다시 열어 주세요.", {
      status: 503,
      headers: { "content-type": "text/plain; charset=utf-8" }
    });
  }
}

async function staleWhileRevalidate(req) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(req, { ignoreSearch: true });
  const update = fetch(req)
    .then((res) => {
      if (storable(res)) cache.put(req, res.clone());
      return res;
    })
    .catch(() => null);
  if (cached) return cached;
  const fresh = await update;
  return fresh || new Response("", { status: 504 });
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf("/api/") !== -1) return;

  if (req.mode === "navigate") {
    event.respondWith(networkFirst(req));
    return;
  }
  // 캐시 버전(?v=)이 붙은 주소는 배포 때마다 새 파일이라, 예전 화면이 한 번 더 보이지 않게 네트워크를 먼저 본다.
  if (url.searchParams.get("v")) {
    event.respondWith(networkFirst(req));
    return;
  }
  event.respondWith(staleWhileRevalidate(req));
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
