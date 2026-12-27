/* =========================================================
   STELNOTE (스텔 노트) — chrome.js
   메인 · 업데이트 기록 페이지가 함께 쓰는 공통 UI
   테마 전환 / 내비게이션 / 스크롤 진행률 / 등장 애니메이션 / 별 배경
   ========================================================= */
(function () {
  "use strict";

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  /* ---------------- theme ---------------- */
  const THEME_KEY = "stellive-portal-theme";
  const FAV_KEY = "stellive-portal-fav";
  const DDAYBAR_KEY = "stellive-portal-ddaybar";
  const root = document.documentElement;
  const themeBtn = $("#themeToggle");
  // 탭 아이콘(파비콘)은 head 의 기본 별 아이콘을 기억해 두고, 최애를 고르면 색만 바꿔 끼운다.
  const iconLink = document.querySelector('link[rel="icon"]');
  const ICON_BASE = iconLink ? iconLink.getAttribute("href") : "";
  let iconHref = "base";

  /* ---------------- 최애 상징색 테마 ----------------
     멤버 상징색(data.js의 color)을 다크/라이트 각각에 맞는 포인트 컬러로 다듬어
     --p1 · --p2 · --p3 · --accent 에 넣는다. 선택값은 localStorage에 남는다. */
  const BG_DARK = [5 / 255, 6 / 255, 15 / 255];
  const BG_LIGHT = [246 / 255, 247 / 255, 252 / 255];
  let favPicker = null;
  let fxRepaint = null;
  let openFavPop = null;

  function hexToRgb(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ""));
    if (!m) return [1, 1, 1];
    const n = parseInt(m[1], 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  function rgbToHsl(r, g, b) {
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
    if (max === min) return [0, 0, l];
    const d = max - min;
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    let h;
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
    return [h, s, l];
  }
  function hslToHex(h, s, l) {
    const f = (p, q, t) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    let r, g, b;
    if (s === 0) { r = g = b = l; }
    else {
      const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p = 2 * l - q;
      r = f(p, q, h + 1 / 3); g = f(p, q, h); b = f(p, q, h - 1 / 3);
    }
    return "#" + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, "0")).join("");
  }
  function relLum(rgb) {
    const c = rgb.map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function contrastRatio(a, b) {
    const x = relLum(a), y = relLum(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }
  function fitContrast(rgb, bg, target) {
    const hsl = rgbToHsl(rgb[0], rgb[1], rgb[2]);
    const dark = bg === BG_DARK;
    const s = Math.max(hsl[1], dark ? 0.55 : 0.52);
    let l = hsl[2];
    for (let i = 0; i < 80; i++) {
      const hex = hslToHex(hsl[0], s, l);
      if (contrastRatio(hexToRgb(hex), bg) >= target) return hex;
      l = Math.max(0, Math.min(1, l + (dark ? 0.01 : -0.01)));
      if (l === 0 || l === 1) break;
    }
    return hslToHex(hsl[0], s, l);
  }
  function paletteOf(hex, mode) {
    const dark = mode !== "light";
    const bg = dark ? BG_DARK : BG_LIGHT;
    const base = hexToRgb(hex);
    const hsl = rgbToHsl(base[0], base[1], base[2]);
    const p2 = fitContrast(base, bg, dark ? 5.2 : 5.0);
    const l2 = rgbToHsl.apply(null, hexToRgb(p2))[2];
    const clamp01 = (v) => Math.max(0, Math.min(1, v));
    const p1 = fitContrast(
      hexToRgb(hslToHex(hsl[0], Math.max(hsl[1], 0.6), clamp01(l2 + (dark ? 0.12 : -0.1)))),
      bg, dark ? 5.6 : 5.4
    );
    const p3 = fitContrast(
      hexToRgb(hslToHex((hsl[0] + (dark ? 20 : -20) / 360 + 1) % 1, Math.max(hsl[1], 0.5), clamp01(l2 + (dark ? 0.03 : -0.03)))),
      bg, dark ? 5.0 : 4.8
    );
    return { p1: p1, p2: p2, p3: p3 };
  }
  function favMembers() {
    const data = window.PORTAL_DATA || {};
    const list = Array.isArray(data.members) ? data.members.slice() : [];
    if (data.founder) list.push(data.founder);
    return list.filter((m) => m && m.id && m.color).map((m) => ({ id: m.id, name: m.name || m.id, color: m.color }));
  }
  function readFav() {
    try {
      const v = JSON.parse(localStorage.getItem(FAV_KEY) || "null");
      if (v && v.id && v.dark && v.light) return v;
    } catch (e) {}
    return null;
  }
  function writeFav(v) {
    try { if (v) localStorage.setItem(FAV_KEY, JSON.stringify(v)); else localStorage.removeItem(FAV_KEY); } catch (e) {}
  }
  function applyFavPalette() {
    const v = readFav();
    if (!v) {
      root.removeAttribute("data-fav");
      ["--p1", "--p2", "--p3", "--accent", "--fav"].forEach((k) => root.style.removeProperty(k));
      paintFavMark(null);
      paintFavicon(null);
      paintThemeColor();
      if (fxRepaint) fxRepaint();
      return;
    }
    const mode = root.getAttribute("data-theme") === "light" ? "light" : "dark";
    const p = v[mode] || v.dark;
    root.style.setProperty("--p1", p.p1);
    root.style.setProperty("--p2", p.p2);
    root.style.setProperty("--p3", p.p3);
    root.style.setProperty("--accent", p.p2);
    root.style.setProperty("--fav", /^#[0-9a-f]{6}$/i.test(String(v.color || "")) ? v.color : p.p2);
    root.setAttribute("data-fav", v.id);
    paintFavMark(v.id);
    paintFavicon(v.id);
    paintThemeColor();
    if (fxRepaint) fxRepaint();
  }
  function setFav(id) {
    if (!id) { writeFav(null); applyFavPalette(); notifyFav(""); return; }
    const m = favMembers().find((x) => x.id === id);
    if (!m) return;
    writeFav({ id: m.id, color: m.color, dark: paletteOf(m.color, "dark"), light: paletteOf(m.color, "light") });
    applyFavPalette();
    notifyFav(m.id);
  }
  function notifyFav(id) {
    document.dispatchEvent(new CustomEvent("stelnote:fav", { detail: { id: id || "" } }));
  }

  /* ---------------- 홈 맨 위 기념일 배너 켜고 끄기 ----------------
     홈 배너는 기본으로 켜져 있고, 닫기 버튼이나 꾸미기 창의 스위치로 끈다.
     고른 값은 이 브라우저에만 남기고, 바뀌면 stelnote:ddaybar 로 알린다. */
  function readDdayBar() {
    try { return localStorage.getItem(DDAYBAR_KEY) !== "off"; } catch (e) { return true; }
  }
  function writeDdayBar(on) {
    try { localStorage.setItem(DDAYBAR_KEY, on ? "on" : "off"); } catch (e) {}
    paintDdayBarSwitch();
    document.dispatchEvent(new CustomEvent("stelnote:ddaybar", { detail: { on: !!on } }));
    return !!on;
  }
  function paintDdayBarSwitch() {
    const input = $("#ddayBarToggle");
    if (input) input.checked = readDdayBar();
  }
  function favLabel(name) {
    const i18n = window.STELNOTE && window.STELNOTE.i18n;
    if (i18n && typeof i18n.favLabel === "function") return i18n.favLabel(name || "");
    return name ? "꾸미기 — 최애 상징색 " + name + " · 배경 효과" : "꾸미기 — 배경 효과 · 최애 상징색";
  }
  function paintFavMark(id) {
    const picker = favPicker;
    const btn = $("#favBtn");
    const color = id ? (favMembers().find((x) => x.id === id) || {}).color : "";
    if (btn) {
      const name = id ? ((favMembers().find((x) => x.id === id) || {}).name || id) : "";
      btn.classList.toggle("is-on", !!id);
      btn.setAttribute("aria-label", favLabel(name));
      btn.title = favLabel("");
      btn.style.setProperty("--fav-dot", color || "var(--text-3)");
    }
    if (!picker) return;
    Array.from(picker.querySelectorAll("[data-fav]")).forEach((b) => {
      const on = b.getAttribute("data-fav") === id && id !== "";
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", String(on));
    });
  }
  /* ---------------- 탭 아이콘 — 최애 상징색 ----------------
     기본은 스텔 노트의 그라데이션 별, 최애를 고르면 그 멤버의 포인트 컬러(p2) 별로 바뀐다.
     아이콘은 페이지를 그릴 때마다 data URL 로 새로 만들고, 최애를 풀면 기본 아이콘으로 돌린다. */
  // 앱 아이콘·브랜드 마크와 같은 네 갈래 별 실루엣 (가운데가 볼록하고 끝이 뾰족한 모양).
  const STAR_PATH = "M55.1 32L54.98 32.03L54.62 32.16L54.03 32.42L53.22 32.84L52.21 33.43L51.03 34.2L49.7 35.13L48.24 36.23L46.7 37.47L45.1 38.85L43.49 40.33L41.88 41.88L40.33 43.49L38.85 45.1L37.47 46.7L36.23 48.24L35.13 49.7L34.2 51.03L33.43 52.21L32.84 53.22L32.42 54.03L32.16 54.62L32.03 54.98L32 55.1L31.97 54.98L31.84 54.62L31.58 54.03L31.16 53.22L30.57 52.21L29.8 51.03L28.87 49.7L27.77 48.24L26.53 46.7L25.15 45.1L23.67 43.49L22.12 41.88L20.51 40.33L18.9 38.85L17.3 37.47L15.76 36.23L14.3 35.13L12.97 34.2L11.79 33.43L10.78 32.84L9.97 32.42L9.38 32.16L9.02 32.03L8.9 32L9.02 31.97L9.38 31.84L9.97 31.58L10.78 31.16L11.79 30.57L12.97 29.8L14.3 28.87L15.76 27.77L17.3 26.53L18.9 25.15L20.51 23.67L22.12 22.12L23.67 20.51L25.15 18.9L26.53 17.3L27.77 15.76L28.87 14.3L29.8 12.97L30.57 11.79L31.16 10.78L31.58 9.97L31.84 9.38L31.97 9.02L32 8.9L32.03 9.02L32.16 9.38L32.42 9.97L32.84 10.78L33.43 11.79L34.2 12.97L35.13 14.3L36.23 15.76L37.47 17.3L38.85 18.9L40.33 20.51L41.88 22.12L43.49 23.67L45.1 25.15L46.7 26.53L48.24 27.77L49.7 28.87L51.03 29.8L52.21 30.57L53.22 31.16L54.03 31.58L54.62 31.84L54.98 31.97Z";
  function starIcon(color, mode) {
    const bg = mode === "light" ? "#f7f7ff" : "#070a18";
    const svg =
      "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'>" +
        "<rect width='64' height='64' rx='16' fill='" + bg + "'/>" +
        "<path d='" + STAR_PATH + "' fill='" + color + "'/>" +
      "</svg>";
    return "data:image/svg+xml," + encodeURIComponent(svg);
  }
  function paintFavicon(id) {
    if (!iconLink) return;
    if (!id) {
      if (iconHref !== "base") {
        iconLink.setAttribute("href", ICON_BASE);
        iconHref = "base";
      }
      return;
    }
    const v = readFav();
    if (!v) return;
    const mode = root.getAttribute("data-theme") === "light" ? "light" : "dark";
    const p = v[mode] || v.dark;
    const href = starIcon(p.p2, mode);
    if (href === iconHref) return;
    iconLink.setAttribute("href", href);
    iconHref = href;
  }

  (function syncFavColor() {
    const v = readFav();
    if (!v) return;
    const m = favMembers().find((x) => x.id === v.id);
    if (!m) { writeFav(null); return; }
    const dark = paletteOf(m.color, "dark");
    const light = paletteOf(m.color, "light");
    const same = (a, b) => a && b && a.p1 === b.p1 && a.p2 === b.p2 && a.p3 === b.p3;
    if (v.color !== m.color || !same(v.dark, dark) || !same(v.light, light)) {
      writeFav({ id: m.id, color: m.color, dark: dark, light: light });
    }
  })();

  /* ---------------- 주소창 색 — 최애 상징색 ----------------
     브라우저 상단 바(theme-color)를 지금 테마의 배경에 최애 상징색을 살짝 섞은 색으로 맞춘다.
     최애를 고르지 않았거나 기본으로 되돌리면 테마 기본 배경색으로 돌아간다. */
  const THEME_BG = { dark: "#05060f", light: "#f7f7ff" };
  const THEME_BG_WINTER = { dark: "#04070e", light: "#eef5fd" };
  function themeColorOf(mode) {
    const v = readFav();
    const table = winterOn() ? THEME_BG_WINTER : THEME_BG;
    const fallback = table[mode] || table.dark;
    if (!v || !/^#[0-9a-f]{6}$/i.test(String(v.color || ""))) return fallback;
    const base = mode === "light" ? BG_LIGHT : BG_DARK;
    const c = hexToRgb(v.color);
    const w = mode === "light" ? 0.26 : 0.34;
    const mix = [0, 1, 2].map((i) => Math.round((base[i] + (c[i] - base[i]) * w) * 255));
    return "#" + mix.map((x) => x.toString(16).padStart(2, "0")).join("");
  }
  function paintThemeColor() {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) return;
    const mode = root.getAttribute("data-theme") === "light" ? "light" : "dark";
    const next = themeColorOf(mode);
    if (meta.getAttribute("content") !== next) meta.setAttribute("content", next);
  }

  /* 화면 테마는 다크 · 라이트 · 시스템(자동) 세 가지다.
     시스템은 저장값을 지워 두고 기기의 prefers-color-scheme 을 그대로 따라간다.
     같은 키를 쓰는 다른 도구도 있어서 자동일 때는 값을 비워 둔다. */
  const darkQuery = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  let themeMode = "system";
  function readThemeMode() {
    let saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
    return saved === "light" || saved === "dark" ? saved : "system";
  }
  function systemTheme() {
    return darkQuery && darkQuery.matches ? "dark" : "light";
  }
  function effectiveTheme(mode) {
    return mode === "system" ? systemTheme() : mode;
  }
  function themeLabel(mode) {
    const i18n = window.STELNOTE && window.STELNOTE.i18n;
    const t = (s) => (i18n && typeof i18n.t === "function" ? i18n.t(s) : s);
    return t(mode === "light" ? "테마: 라이트" : mode === "dark" ? "테마: 다크" : "테마: 시스템 (자동)");
  }
  function paintThemeMode() {
    root.setAttribute("data-theme-mode", themeMode);
    if (themeBtn) {
      const label = themeLabel(themeMode);
      themeBtn.setAttribute("aria-label", label);
      themeBtn.title = label;
    }
    const picker = $(".mode-pick");
    if (picker) {
      Array.from(picker.querySelectorAll("[data-theme-mode]")).forEach((b) => {
        const on = b.getAttribute("data-theme-mode") === themeMode;
        b.classList.toggle("is-on", on);
        b.setAttribute("aria-pressed", String(on));
      });
    }
  }
  function applyTheme(mode) {
    root.setAttribute("data-theme", mode);
    applyFavPalette();
  }
  function setThemeMode(mode) {
    themeMode = mode === "light" || mode === "dark" ? mode : "system";
    try {
      if (themeMode === "system") localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, themeMode);
    } catch (e) {}
    applyTheme(effectiveTheme(themeMode));
    paintThemeMode();
    document.dispatchEvent(new CustomEvent("stelnote:theme", { detail: { mode: themeMode, theme: effectiveTheme(themeMode) } }));
  }
  (function initTheme() {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved !== null && saved !== "light" && saved !== "dark") localStorage.removeItem(THEME_KEY);
    } catch (e) {}
    themeMode = readThemeMode();
    applyTheme(effectiveTheme(themeMode));
    paintThemeMode();
  })();
  if (darkQuery) {
    const onSystemTheme = () => {
      if (themeMode !== "system") return;
      applyTheme(systemTheme());
      document.dispatchEvent(new CustomEvent("stelnote:theme", { detail: { mode: themeMode, theme: systemTheme() } }));
    };
    if (typeof darkQuery.addEventListener === "function") darkQuery.addEventListener("change", onSystemTheme);
    else if (typeof darkQuery.addListener === "function") darkQuery.addListener(onSystemTheme);
  }
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const sys = systemTheme();
      const next = themeMode === "system" ? (sys === "dark" ? "light" : "dark") : themeMode !== sys ? sys : "system";
      setThemeMode(next);
    });
  }
  document.addEventListener("stelnote:lang", paintThemeMode);

  /* ---------------- 겨울 테마 ----------------
     기본은 켜짐이고, 페이지가 그리는 순간부터 겨울 밤하늘과 눈이 함께 나온다.
     상단 눈송이 버튼과 꾸미기 창의 스위치가 같은 값을 보고, 고른 값은 이 브라우저에 남는다. */
  const WINTER_KEY = "stellive-portal-winter";
  function winterOn() {
    return root.getAttribute("data-season") === "winter";
  }
  function winterLabel(suffix) {
    const i18n = window.STELNOTE && window.STELNOTE.i18n;
    const t = (s) => (i18n && typeof i18n.t === "function" ? i18n.t(s) : s);
    return t(suffix ? "겨울 테마 " + suffix : "겨울 테마");
  }
  function paintWinter() {
    const on = winterOn();
    const btn = $("#winterToggle");
    if (btn) {
      const label = winterLabel(on ? "끄기" : "켜기");
      btn.classList.toggle("is-on", on);
      btn.setAttribute("aria-pressed", String(on));
      btn.setAttribute("aria-label", label);
      btn.title = label;
    }
    const sw = $("#winterSwitch");
    if (sw) {
      sw.checked = on;
      sw.setAttribute("aria-label", winterLabel(""));
    }
  }
  function applyWinter(on, remember) {
    if (on) root.setAttribute("data-season", "winter");
    else root.removeAttribute("data-season");
    if (remember) {
      try { localStorage.setItem(WINTER_KEY, on ? "on" : "off"); } catch (e) {}
    }
    paintWinter();
    paintThemeColor();
  }
  function toggleWinter() {
    applyWinter(!winterOn(), true);
  }

  // 눈송이는 배경(.sky) 위에 겹쳐 그려 글자와 버튼은 건드리지 않는다.
  (function buildSnow() {
    const sky = $(".sky");
    if (!sky) return;
    const snow = document.createElement("div");
    snow.className = "snow";
    snow.id = "snowfall";
    snow.setAttribute("aria-hidden", "true");
    snow.innerHTML = "<i></i><i></i><i></i>";
    sky.appendChild(snow);
  })();

  (function buildWinterButton() {
    const actions = $(".nav__actions");
    if (!actions) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "winterToggle";
    btn.className = "icon-btn winter-btn";
    btn.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" ' +
        'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M12 2.9v18.2M9.7 5.2l2.3 2.3 2.3-2.3M9.7 18.8l2.3-2.3 2.3 2.3"/>' +
        '<path d="M12 2.9v18.2M9.7 5.2l2.3 2.3 2.3-2.3M9.7 18.8l2.3-2.3 2.3 2.3" transform="rotate(60 12 12)"/>' +
        '<path d="M12 2.9v18.2M9.7 5.2l2.3 2.3 2.3-2.3M9.7 18.8l2.3-2.3 2.3 2.3" transform="rotate(120 12 12)"/>' +
      "</svg>";
    actions.insertBefore(btn, themeBtn || $("#menuBtn"));
    btn.addEventListener("click", toggleWinter);
    paintWinter();
  })();
  document.addEventListener("stelnote:lang", paintWinter);

  /* ---------------- 최애 상징색 선택기 ---------------- */
  (function buildFavPicker() {
    const actions = $(".nav__actions");
    if (!actions) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "favBtn";
    btn.className = "icon-btn fav-btn";
    btn.setAttribute("aria-label", "꾸미기 — 배경 효과 · 최애 상징색");
    btn.setAttribute("aria-haspopup", "dialog");
    btn.setAttribute("aria-expanded", "false");
    btn.title = "꾸미기 — 배경 효과 · 최애 상징색";
    btn.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">' +
        '<circle cx="12" cy="12" r="8.5"/>' +
        '<circle cx="12" cy="7.6" r="1.5" fill="currentColor" stroke="none"/>' +
        '<circle cx="8.1" cy="13.4" r="1.5" fill="currentColor" stroke="none"/>' +
        '<circle cx="15.9" cy="13.4" r="1.5" fill="currentColor" stroke="none"/>' +
      "</svg><span class=\"fav-btn__dot\" aria-hidden=\"true\"></span>";
    actions.insertBefore(btn, themeBtn || $("#menuBtn"));

    const pop = document.createElement("div");
    pop.className = "fav-pop";
    pop.id = "favPop";
    pop.hidden = true;
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-label", "꾸미기 — 배경 효과 · 최애 상징색");
    pop.innerHTML =
      '<div class="fav-pop__head">' +
        '<p class="fav-pop__title">꾸미기</p>' +
        '<p class="fav-pop__sub">배경 효과와 최애 상징색을 여기서 바꿔요. 고른 값은 이 브라우저에 남아요.</p>' +
      "</div>" +
      '<p class="fav-pop__label fav-pop__label--mode">화면 테마</p>' +
      '<div class="lang-pick mode-pick" role="group" aria-label="화면 테마">' +
        '<button class="lang-pick__btn" type="button" data-theme-mode="system" aria-pressed="false">시스템 (자동)</button>' +
        '<button class="lang-pick__btn" type="button" data-theme-mode="light" aria-pressed="false">라이트</button>' +
        '<button class="lang-pick__btn" type="button" data-theme-mode="dark" aria-pressed="false">다크</button>' +
      '</div>' +
      '<p class="fav-pop__label fav-pop__label--fx">배경 효과</p>' +
      '<div class="fx-pick" role="radiogroup" aria-label="배경 효과"></div>' +
      '<div class="fav-pop__row">' +
        '<span class="fav-pop__row-txt">' +
          '<span class="fav-pop__row-title">겨울 테마</span>' +
          '<span class="fav-pop__row-sub">눈 내리는 겨울 밤으로 바꿔요. 끄면 원래 밤하늘로 돌아가요.</span>' +
        '</span>' +
        '<label class="switch switch--mini">' +
          '<input type="checkbox" id="winterSwitch">' +
          '<span class="switch__track" aria-hidden="true"></span>' +
        '</label>' +
      '</div>' +
      '<div class="fav-pop__row">' +
        '<span class="fav-pop__row-txt">' +
          '<span class="fav-pop__row-title">기념일 배너</span>' +
          '<span class="fav-pop__row-sub">홈 맨 위에 최애의 다음 생일·기념일까지 남은 날을 한 줄로 보여 줘요.</span>' +
        '</span>' +
        '<label class="switch switch--mini">' +
          '<input type="checkbox" id="ddayBarToggle">' +
          '<span class="switch__track" aria-hidden="true"></span>' +
        '</label>' +
      '</div>' +
      '<p class="fav-pop__label fav-pop__label--lang">언어</p>' +
      '<div class="lang-pick" role="group" aria-label="언어">' +
        '<button class="lang-pick__btn" type="button" data-lang="ko" aria-pressed="false">KO</button>' +
        '<button class="lang-pick__btn" type="button" data-lang="en" aria-pressed="false">EN</button>' +
        '<button class="lang-pick__btn" type="button" data-lang="ja" aria-pressed="false">JA</button>' +
      '</div>' +
      '<p class="fav-pop__label fav-pop__label--theme">최애 상징색 테마</p>' +
      '<div class="fav-pop__grid"></div>' +
      '<p class="fav-pop__hint">고른 최애는 홈 위쪽 스포트라이트 카드에 바로 떠요.</p>' +
      '<button class="fav-pop__reset" type="button" data-fav="">기본 테마로 되돌리기</button>';
    document.body.appendChild(pop);

    const grid = $(".fav-pop__grid", pop);
    grid.innerHTML = favMembers().map((m) =>
      '<button class="favpick" type="button" data-fav="' + m.id + '" aria-pressed="false">' +
        '<span class="favpick__dot" style="--c:' + m.color + '" aria-hidden="true"></span>' +
        '<span class="favpick__name">' + m.name + "</span>" +
      "</button>"
    ).join("");
    favPicker = pop;

    function open(open) {
      pop.hidden = !open;
      btn.setAttribute("aria-expanded", String(open));
      btn.classList.toggle("is-open", open);
      if (open) {
        paintFavMark((readFav() || {}).id || null);
        paintDdayBarSwitch();
        paintWinter();
        paintThemeMode();
      }
    }
    openFavPop = open;
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      open(pop.hidden);
    });
    const langBox = $(".lang-pick", pop);
    if (langBox) {
      langBox.addEventListener("click", (e) => {
        const pickLang = e.target.closest("[data-lang]");
        if (!pickLang) return;
        const i18n = window.STELNOTE && window.STELNOTE.i18n;
        if (i18n && typeof i18n.set === "function") i18n.set(pickLang.getAttribute("data-lang"));
      });
    }
    pop.addEventListener("click", (e) => {
      // html 요소에도 data-fav(지금 테마)가 붙어 있어서, 창 안쪽 요소만 고른다.
      const pick = e.target.closest("[data-fav]");
      if (!pick || !pop.contains(pick)) return;
      setFav(pick.getAttribute("data-fav") || "");
      open(false);
      btn.focus();
    });
    const modeBox = $(".mode-pick", pop);
    if (modeBox) {
      modeBox.addEventListener("click", (e) => {
        const pick = e.target.closest("[data-theme-mode]");
        if (!pick) return;
        setThemeMode(pick.getAttribute("data-theme-mode") || "system");
      });
    }
    const barToggle = $("#ddayBarToggle", pop);
    if (barToggle) {
      barToggle.addEventListener("change", () => writeDdayBar(!!barToggle.checked));
    }
    const winterSwitch = $("#winterSwitch", pop);
    if (winterSwitch) {
      winterSwitch.addEventListener("change", () => applyWinter(!!winterSwitch.checked, true));
    }
    const fxBox = $(".fx-pick", pop);
    if (fxBox) {
      fxBox.addEventListener("click", (e) => {
        const pick = e.target.closest("[data-fx]");
        if (!pick) return;
        applyFx(pick.getAttribute("data-fx") || "off", true);
      });
    }
    document.addEventListener("click", (e) => {
      if (pop.hidden) return;
      if (e.target === btn || btn.contains(e.target) || pop.contains(e.target)) return;
      // 홈 스포트라이트처럼 다른 자리에서 이 창을 여는 버튼은 바로 닫히지 않게 둔다.
      if (e.target.closest && e.target.closest("[data-fav-open]")) return;
      open(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !pop.hidden) { open(false); btn.focus(); }
    });
    paintFavMark((readFav() || {}).id || null);
    paintWinter();
    paintThemeMode();
  })();

  /* ---------------- 배경 효과 ----------------
     눈 · 별빛 · 최애 컬러 파티클을 .sky 안 캔버스 하나에 그린다.
     고른 효과는 localStorage에 남아 페이지를 옮겨도 이어지고,
     움직임 줄이기(prefers-reduced-motion)를 켰다면 한 장면만 그리고 멈춘다. */
  const FX_KEY = "stellive-portal-fx";
  const FX_LIST = [
    { id: "off", icon: "◌", label: "끄기" },
    { id: "snow", icon: "❄️", label: "눈" },
    { id: "stars", icon: "✨", label: "별빛" },
    { id: "fav", icon: "🎨", label: "최애 컬러" }
  ];
  const FX_REDUCE = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const fxLayer = document.createElement("canvas");
  fxLayer.id = "fxLayer";
  fxLayer.setAttribute("aria-hidden", "true");
  (function mountFxLayer() {
    const sky = $(".sky");
    if (sky) sky.appendChild(fxLayer);
    else document.body.insertBefore(fxLayer, document.body.firstChild);
  })();

  const fx = {
    mode: "off",
    ctx: fxLayer.getContext("2d"),
    w: 0, h: 0, dpr: 1,
    items: [], raf: 0, running: false, last: 0,
    light: false, colors: ["#a9e5ff", "#ad97f3", "#f4a5c2"],
    sprites: {}
  };
  try {
    const saved = localStorage.getItem(FX_KEY);
    if (FX_LIST.some((f) => f.id === saved)) fx.mode = saved;
  } catch (e) {}

  function fxHexA(hex, a) {
    const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex || ""));
    if (!m) return "rgba(173,151,243," + a + ")";
    let h = m[1];
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const n = parseInt(h, 16);
    return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
  }

  function fxSprite(hex) {
    if (fx.sprites[hex]) return fx.sprites[hex];
    const size = 64;
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const g2 = c.getContext("2d");
    if (!g2) return null;
    const g = g2.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, fxHexA(hex, 0.95));
    g.addColorStop(0.4, fxHexA(hex, 0.5));
    g.addColorStop(1, fxHexA(hex, 0));
    g2.fillStyle = g;
    g2.fillRect(0, 0, size, size);
    fx.sprites[hex] = c;
    return c;
  }

  function fxPalette() {
    if (!fx.ctx) return;
    const cs = getComputedStyle(root);
    const read = (name, fallback) => {
      const v = String(cs.getPropertyValue(name) || "").trim();
      return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v) ? v : fallback;
    };
    fx.colors = [read("--p1", "#a9e5ff"), read("--p2", "#ad97f3"), read("--p3", "#f4a5c2")];
    fx.light = root.getAttribute("data-theme") === "light";
    if (fx.mode === "fav") fxSeed();
  }
  fxRepaint = function () {
    if (fx.mode === "off") return;
    fxPalette();
    if (FX_REDUCE) fxDraw(0);
  };

  function fxResize() {
    const w = fxLayer.clientWidth || window.innerWidth;
    const h = fxLayer.clientHeight || window.innerHeight;
    fx.dpr = Math.min(window.devicePixelRatio || 1, 1.6);
    fx.w = w;
    fx.h = h;
    fxLayer.width = Math.round(w * fx.dpr);
    fxLayer.height = Math.round(h * fx.dpr);
    fx.ctx.setTransform(fx.dpr, 0, 0, fx.dpr, 0, 0);
  }

  function fxCount(per, min, max) {
    return Math.max(min, Math.min(max, Math.round((fx.w * fx.h) / per)));
  }

  function fxSeed() {
    if (!fx.ctx || !fx.w) return;
    fx.items = [];
    if (fx.mode === "snow") {
      const n = fxCount(9000, 26, 200);
      for (let i = 0; i < n; i++) {
        const r = 1.1 + Math.random() * 2.3;
        fx.items.push({
          x: Math.random() * fx.w, y: Math.random() * fx.h, r: r,
          vy: 16 + Math.random() * 34, sway: 5 + Math.random() * 16,
          spin: 0.4 + Math.random() * 1.1, ph: Math.random() * Math.PI * 2,
          a: 0.35 + Math.random() * 0.55
        });
      }
    } else if (fx.mode === "stars") {
      const n = fxCount(24000, 14, 62);
      for (let i = 0; i < n; i++) {
        fx.items.push({
          x: Math.random() * fx.w, y: Math.random() * fx.h,
          r: 2 + Math.random() * 3.4, rise: 3 + Math.random() * 9,
          tw: 0.6 + Math.random() * 1.6, ph: Math.random() * Math.PI * 2,
          alpha: 0.5
        });
      }
    } else if (fx.mode === "fav") {
      const n = fxCount(20000, 16, 70);
      for (let i = 0; i < n; i++) {
        fx.items.push({
          x: Math.random() * fx.w, y: Math.random() * fx.h,
          r: 1.8 + Math.random() * 3.6, vy: -(6 + Math.random() * 16),
          sway: 5 + Math.random() * 16, spin: 0.3 + Math.random() * 0.9,
          ph: Math.random() * Math.PI * 2, a: 0.28 + Math.random() * 0.4,
          ci: Math.floor(Math.random() * 3)
        });
      }
    }
  }

  function fxDraw(dt) {
    const c = fx.ctx;
    if (!c || fx.mode === "off") return;
    c.clearRect(0, 0, fx.w, fx.h);
    const spark = fx.light ? "116,104,196" : "236,240,255";

    fx.items.forEach((p) => {
      if (fx.mode === "snow") {
        if (dt) {
          p.y += p.vy * dt;
          p.ph += p.spin * dt;
          p.x += Math.sin(p.ph) * p.sway * dt;
          if (p.y - p.r > fx.h) { p.y = -p.r * 2; p.x = Math.random() * fx.w; }
          if (p.x < -12) p.x = fx.w + 12;
          else if (p.x > fx.w + 12) p.x = -12;
        }
        const flakeSprite = fxSprite(fx.light ? "#7c8cbf" : "#eef4ff");
        if (flakeSprite) {
          const sz = p.r * 5;
          c.globalAlpha = p.a;
          c.drawImage(flakeSprite, p.x - sz / 2, p.y - sz / 2, sz, sz);
          c.globalAlpha = 1;
        }
        return;
      }

      if (fx.mode === "stars") {
        if (dt) {
          p.y -= p.rise * dt;
          p.ph += p.tw * dt;
          p.alpha = 0.28 + 0.72 * (0.5 + 0.5 * Math.sin(p.ph));
          if (p.y < -p.r * 3) { p.y = fx.h + p.r * 3; p.x = Math.random() * fx.w; }
        }
        const a = p.alpha;
        c.strokeStyle = "rgba(" + spark + "," + (a * 0.85).toFixed(3) + ")";
        c.lineWidth = 1.05;
        c.beginPath();
        c.moveTo(p.x, p.y - p.r * 2.4);
        c.lineTo(p.x, p.y + p.r * 2.4);
        c.moveTo(p.x - p.r * 2.4, p.y);
        c.lineTo(p.x + p.r * 2.4, p.y);
        c.stroke();
        c.beginPath();
        c.arc(p.x, p.y, p.r * 0.62, 0, Math.PI * 2);
        c.fillStyle = "rgba(" + spark + "," + (a * 0.5).toFixed(3) + ")";
        c.fill();
        return;
      }

      if (dt) {
        p.y += p.vy * dt;
        p.ph += p.spin * dt;
        p.x += Math.sin(p.ph) * p.sway * dt;
        if (p.y + p.r * 3 < 0) { p.y = fx.h + p.r * 3; p.x = Math.random() * fx.w; }
      }
      const sprite = fxSprite(fx.colors[p.ci] || "#ad97f3");
      if (!sprite) return;
      const size = p.r * 4.4;
      c.globalAlpha = p.a;
      c.drawImage(sprite, p.x - size / 2, p.y - size / 2, size, size);
      c.globalAlpha = 1;
    });
  }

  function fxFrame(t) {
    if (!fx.running) return;
    const dt = fx.last ? Math.min(0.05, (t - fx.last) / 1000) : 0.016;
    fx.last = t;
    fxDraw(dt);
    fx.raf = requestAnimationFrame(fxFrame);
  }

  function fxStop() {
    fx.running = false;
    fx.last = 0;
    if (fx.raf) cancelAnimationFrame(fx.raf);
    fx.raf = 0;
    if (fx.ctx) fx.ctx.clearRect(0, 0, fx.w, fx.h);
  }

  function fxPaintChips() {
    const box = $(".fx-pick");
    if (!box) return;
    if (!box.childElementCount) {
      box.innerHTML = FX_LIST.map((f) =>
        '<button class="fx-pick__btn" type="button" role="radio" data-fx="' + f.id + '" aria-checked="false">' +
          '<span class="fx-pick__ico" aria-hidden="true">' + f.icon + "</span>" +
          '<span class="fx-pick__txt">' + f.label + "</span>" +
        "</button>"
      ).join("");
    }
    Array.from(box.querySelectorAll("[data-fx]")).forEach((b) => {
      const on = b.getAttribute("data-fx") === fx.mode;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-checked", String(on));
    });
  }

  function applyFx(mode, remember) {
    fx.mode = FX_LIST.some((f) => f.id === mode) ? mode : "off";
    if (remember) {
      try { localStorage.setItem(FX_KEY, fx.mode); } catch (e) {}
    }
    // 배경 효과 자체가 눈이라면 테마의 눈은 잠시 감추고 한 쪽만 그린다.
    root.classList.toggle("has-fx-snow", fx.mode === "snow");
    fxPaintChips();
    fxStop();
    fxLayer.style.display = fx.mode === "off" || !fx.ctx ? "none" : "block";
    if (fx.mode === "off" || !fx.ctx) return;
    fxResize();
    fxPalette();
    fxSeed();
    if (FX_REDUCE) { fxDraw(0); return; }
    fx.running = true;
    fx.last = 0;
    fx.raf = requestAnimationFrame(fxFrame);
  }

  window.addEventListener("resize", debounce(() => {
    if (fx.mode === "off") return;
    fxResize();
    fxSeed();
    if (FX_REDUCE) fxDraw(0);
  }, 200));

  document.addEventListener("visibilitychange", () => {
    if (fx.mode === "off" || FX_REDUCE) return;
    if (document.hidden) {
      fx.running = false;
      if (fx.raf) cancelAnimationFrame(fx.raf);
      fx.raf = 0;
    } else if (!fx.running) {
      fx.running = true;
      fx.last = 0;
      fx.raf = requestAnimationFrame(fxFrame);
    }
  });

  applyFx(fx.mode, false);

  /* ---------------- 오류 · 문의 제보 창 ----------------
     사이트 어디서든 푸터의 '오류 · 문의 제보'로 연다. 보내는 것은 종류·내용·
     지금 페이지 경로·화면 크기와 (적었을 때만) 연락처뿐이고,
     로그인 정보·토큰·주소 쿼리는 보내지 않는다. */
  const FB_API = "https://stelnote-auth.stelnote.workers.dev/api/feedback";
  const FB_MSG_MIN = 5;
  const FB_MSG_MAX = 500;
  let fbBox = null;
  let fbBusy = false;
  let fbCloseTimer = 0;

  function fbText(text) {
    const i18n = window.STELNOTE && window.STELNOTE.i18n;
    return i18n && typeof i18n.t === "function" ? i18n.t(text) : text;
  }

  function buildFeedback() {
    // 푸터에 여는 칸을 붙인다. 이미 있으면 다시 만들지 않는다.
    const links = $(".foot__links");
    if (links && !$("[data-feedback]", links)) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "foot__fb";
      btn.setAttribute("data-feedback", "");
      btn.textContent = "오류 · 문의 제보";
      links.appendChild(btn);
    }
    if (fbBox) return;

    fbBox = document.createElement("div");
    fbBox.className = "fb";
    fbBox.id = "fbModal";
    fbBox.hidden = true;
    fbBox.innerHTML =
      '<div class="fb__backdrop" data-fb-close></div>' +
      '<div class="fb__panel" role="dialog" aria-modal="true" aria-labelledby="fbTitle" tabindex="-1">' +
        '<button class="fb__x" type="button" data-fb-close aria-label="닫기">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>' +
        '</button>' +
        '<p class="fb__eyebrow">FEEDBACK</p>' +
        '<h2 class="fb__title" id="fbTitle">오류 · 문의 제보</h2>' +
        '<p class="fb__sub">사이트를 쓰다가 고장 난 곳이나 불편한 점을 알려 주세요. 보낸 내용은 만든 사람에게 바로 전해져요.</p>' +
        '<form class="fb__form" id="fbForm" novalidate>' +
          '<fieldset class="fb__kinds">' +
            '<legend class="fb__legend">종류</legend>' +
            '<label class="fb__kind"><input type="radio" name="fbKind" value="bug" checked><span class="fb__kind-ico" aria-hidden="true">🐞</span><span class="fb__kind-txt">오류 제보</span></label>' +
            '<label class="fb__kind"><input type="radio" name="fbKind" value="idea"><span class="fb__kind-ico" aria-hidden="true">💡</span><span class="fb__kind-txt">기능 건의</span></label>' +
            '<label class="fb__kind"><input type="radio" name="fbKind" value="other"><span class="fb__kind-ico" aria-hidden="true">✉️</span><span class="fb__kind-txt">기타 문의</span></label>' +
          '</fieldset>' +
          '<label class="fb__field">' +
            '<span class="fb__label">내용 <em>필수</em></span>' +
            '<textarea id="fbMessage" maxlength="500" rows="4"></textarea>' +
            '<span class="fb__count" id="fbCount">0 / 500</span>' +
          '</label>' +
          '<label class="fb__field fb__field--half">' +
            '<span class="fb__label">답변 받을 곳 <em>선택</em></span>' +
            '<input id="fbContact" type="text" maxlength="60" autocomplete="off">' +
          '</label>' +
          '<p class="fb__auto">지금 보고 있는 페이지와 화면 크기가 함께 전달돼요.</p>' +
          '<p class="fb__privacy">로그인 정보·비밀번호·토큰은 보내지 않아요. 연락처를 적으면 답장에만 써요.</p>' +
          '<p class="fb__state" id="fbState" role="status" aria-live="polite"></p>' +
          '<div class="fb__actions">' +
            '<button class="btn btn--primary btn--sm" type="submit" id="fbSend">보내기</button>' +
            '<button class="btn btn--ghost btn--sm" type="button" data-fb-close>닫기</button>' +
          '</div>' +
        '</form>' +
      '</div>';
    document.body.appendChild(fbBox);

    const form = $("#fbForm", fbBox);
    const msg = $("#fbMessage", fbBox);
    const contact = $("#fbContact", fbBox);
    const counter = $("#fbCount", fbBox);
    const send = $("#fbSend", fbBox);

    function paintCount() {
      const n = String(msg.value || "").length;
      counter.textContent = n + " / " + FB_MSG_MAX;
      counter.classList.toggle("is-over", n >= FB_MSG_MAX);
    }
    msg.addEventListener("input", paintCount);

    const kindBox = $(".fb__kinds", fbBox);
    function paintKinds() {
      if (!kindBox) return;
      Array.from(kindBox.querySelectorAll(".fb__kind")).forEach((lab) => {
        const input = lab.querySelector("input");
        lab.classList.toggle("is-on", !!(input && input.checked));
      });
    }
    form.addEventListener("change", (e) => {
      if (e.target && e.target.name === "fbKind") paintKinds();
    });
    paintKinds();

    fbBox.addEventListener("click", (e) => {
      if (e.target.closest("[data-fb-close]")) closeFeedback();
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (fbBusy) return;
      const message = String(msg.value || "").replace(/\s+/g, " ").trim();
      if (message.length < FB_MSG_MIN) {
        fbSay(fbText("5자 이상 적어 주세요."), "warn");
        msg.focus();
        return;
      }
      const picked = form.querySelector('input[name="fbKind"]:checked');
      const kind = picked ? picked.value : "other";
      const note = String(contact.value || "").replace(/\s+/g, " ").trim().slice(0, 60);
      const viewport = Math.round(window.innerWidth) + "x" + Math.round(window.innerHeight);

      fbBusy = true;
      send.disabled = true;
      fbSay(fbText("보내는 중…"), "wait");
      fetch(FB_API, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind: kind, message: message, contact: note, page: location.pathname, viewport: viewport }),
        mode: "cors",
        cache: "no-store",
        credentials: "omit",
      })
        .then((res) => res.json().then((body) => ({ ok: res.ok, status: res.status, body: body })).catch(() => ({ ok: false, status: res.status, body: null })))
        .then((r) => {
          fbBusy = false;
          if (r.ok && r.body && r.body.ok) {
            form.reset();
            paintCount();
            fbSay(fbText("잘 보냈어요. 고마워요!"), "done");
            send.disabled = false;
            clearTimeout(fbCloseTimer);
            fbCloseTimer = setTimeout(closeFeedback, 1800);
            return;
          }
          send.disabled = false;
          if (r.status === 429) fbSay(fbText("너무 자주 보냈어요. 잠시 뒤 다시 보내 주세요."), "warn");
          else fbSay(fbText("보내지 못했어요. 잠시 뒤 다시 시도해 주세요."), "warn");
        })
        .catch(() => {
          fbBusy = false;
          send.disabled = false;
          fbSay(fbText("보내지 못했어요. 잠시 뒤 다시 시도해 주세요."), "warn");
        });
    });

    paintFbLang();
  }

  function fbSay(text, tone) {
    const el = fbBox && $("#fbState", fbBox);
    if (!el) return;
    el.textContent = String(text || "");
    el.dataset.tone = tone || "";
  }

  // 입력 칸의 안내 글자는 번역 사전이 바꾸지 못하는 자리라 언어에 맞춰 직접 채운다.
  function paintFbLang() {
    if (!fbBox) return;
    const lang = (window.STELNOTE && window.STELNOTE.i18n && typeof window.STELNOTE.i18n.lang === "function")
      ? window.STELNOTE.i18n.lang() : "ko";
    const msg = $("#fbMessage", fbBox);
    const contact = $("#fbContact", fbBox);
    const x = $(".fb__x", fbBox);
    if (msg) msg.setAttribute("placeholder", lang === "en" ? "Tell us what went wrong or felt awkward (5+ characters)."
      : lang === "ja" ? "どこが不便だったか教えてください（5文字以上）"
      : "어떤 점이 불편했는지 적어 주세요. (5자 이상)");
    if (contact) contact.setAttribute("placeholder", lang === "en" ? "Discord ID · email (optional)"
      : lang === "ja" ? "Discord ID・メールなど（任意）"
      : "디코 ID · 메일 등 (없으면 비워 두세요)");
    if (x) x.setAttribute("aria-label", fbText("닫기"));
    if (!fbBusy) fbSay("", "");
  }

  function openFeedback() {
    buildFeedback();
    const panel = $(".fb__panel", fbBox);
    fbBox.hidden = false;
    document.body.style.overflow = "hidden";
    paintFbLang();
    if (panel) panel.focus();
  }

  function closeFeedback() {
    if (!fbBox || fbBox.hidden) return;
    clearTimeout(fbCloseTimer);
    fbBox.hidden = true;
    document.body.style.overflow = "";
    fbSay("", "");
    const btn = $(".foot__fb");
    if (btn) btn.focus();
  }

  document.addEventListener("click", (e) => {
    const trigger = e.target.closest && e.target.closest("[data-feedback]");
    if (!trigger) return;
    e.preventDefault();
    openFeedback();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !fbBox || fbBox.hidden) return;
    closeFeedback();
  });
  document.addEventListener("DOMContentLoaded", () => {
    buildFeedback();
  });
  document.addEventListener("stelnote:lang", paintFbLang);

  /* ---------------- 페이지 · 메뉴 이름 ---------------- */
  const NAV_DEFAULT = {
    dday: "D-DAY",
    links: "링크",
    members: "멤버",
    timeline: "연혁",
    live: "라이브",
    records: "내 스텔라이브 기록",
    song: "추천곡",
    updates: "업데이트"
  };
  const RECORD_TITLE_FALLBACK = NAV_DEFAULT.records;
  let siteNavLabels = null;

  // 메뉴 이름을 지금 언어로. 사전에 없는 이름(직접 바꾼 이름)은 그대로 둔다.
  function navText(label) {
    const i18n = window.STELNOTE && window.STELNOTE.i18n;
    return i18n && typeof i18n.t === "function" ? i18n.t(label) : label;
  }

  function navLabels(custom) {
    const out = Object.assign({}, NAV_DEFAULT);
    if (custom && typeof custom === "object") {
      Object.keys(NAV_DEFAULT).forEach((k) => {
        const v = custom[k];
        if (typeof v === "string" && v.trim()) out[k] = v.trim();
      });
    }
    return out;
  }

  function recordsTitle() {
    const site = window.PORTAL_DATA && window.PORTAL_DATA.site;
    return (site && site.recordsTitle) || RECORD_TITLE_FALLBACK;
  }

  // 기록 페이지 탭 제목: 언어에 맞춰 뒤에 붙는 설명도 같이 바꾼다.
  function recordsDocTitle(title) {
    const i18n = window.STELNOTE && window.STELNOTE.i18n;
    const lang = i18n && typeof i18n.lang === "function" ? i18n.lang() : "ko";
    const suffix = lang === "en" ? " — StelLive follow & subscription log"
      : lang === "ja" ? " — STELLIVEフォロー・購読の記録"
      : " — 스텔라이브 팔로우·구독 기록";
    return navText(title) + " · StelNote" + suffix;
  }

  // 상단 내비게이션 8개 이름을 서버 설정값으로 갈아 끼운다. 라이브 칸의 ON AIR 배지는 그대로 둔다.
  function applyNavLabels(custom) {
    const labels = navLabels(custom);
    $$("[data-nav-key]").forEach((el) => {
      const key = el.getAttribute("data-nav-key");
      const label = labels[key];
      if (!label) return;
      if (key === "live") {
        const badge = $(".live-badge", el);
        Array.from(el.childNodes).forEach((n) => { if (n.nodeType === 3) el.removeChild(n); });
        el.insertBefore(document.createTextNode(navText(label)), el.firstChild);
        if (badge && badge.parentNode !== el) el.appendChild(badge);
        el.setAttribute("data-live-nav", navText(label));
        return;
      }
      el.textContent = navText(label);
    });
    if (lastLive) paintNavLive(lastLive);
  }

  // 지금 시각에 맞는 공지 — 서버가 고른 공지(단일·예약 큐)를 그대로 따르고,
  // 상태 값이 없을 때만 시작·종료 시각으로 직접 판단한다. 상단 배너를 그리는 쪽(admin.js)도 이 판별을 쓴다.
  function activeNotice(config) {
    const cfg = config && typeof config === "object" ? config : {};
    const text = String(cfg.noticeText || "").trim();
    if (!cfg.noticeEnabled || !text) return null;
    let live;
    if (typeof cfg.noticeState === "string" && cfg.noticeState) {
      live = cfg.noticeState === "live";
    } else {
      const start = Date.parse(cfg.noticeStartAt || "");
      const end = Date.parse(cfg.noticeEndAt || "");
      const now = Date.now();
      live = !(isFinite(start) && now < start) && !(isFinite(end) && now >= end);
    }
    if (!live) return null;
    const tone = ["default", "red", "purple", "green", "blue"].indexOf(cfg.noticeTone) >= 0 ? cfg.noticeTone : "default";
    return {
      text: text,
      tone: tone,
      link: cfg.noticeLink || "",
      fromQueue: !!cfg.noticeFromQueue,
      nextChangeAt: cfg.noticeNextChangeAt || ""
    };
  }

  // 사이트 설정(메뉴 이름 · 기록 페이지 제목)을 한 번에 반영한다. admin.js 가 서버 값을 읽은 뒤 부른다.
  function applySiteConfig(config) {
    const cfg = config && typeof config === "object" ? config : {};
    siteNavLabels = cfg.nav || null;
    const active = activeNotice(cfg);
    const tone = active ? active.tone : (["default", "red", "purple", "green", "blue"].indexOf(cfg.noticeTone) >= 0 ? cfg.noticeTone : "default");
    root.setAttribute("data-notice-tone", tone);
    const labels = navLabels(cfg.nav);
    const title = (typeof cfg.recordsTitle === "string" && cfg.recordsTitle.trim()) || labels.records;
    labels.records = title;
    applyNavLabels(labels);
    $$("[data-records-title]").forEach((el) => { el.textContent = title; });
    $$("[data-records-nav]").forEach((a) => { a.textContent = title; });
    if (root.hasAttribute("data-records-page")) {
      document.title = recordsDocTitle(title);
    }
  }

  $$("[data-records-nav]").forEach((a) => { a.textContent = recordsTitle(); });
  $$("[data-records-title]").forEach((el) => { el.textContent = recordsTitle(); });
  if (root.hasAttribute("data-records-page")) {
    document.title = recordsDocTitle(recordsTitle());
  }

  /* ---------------- chzzk login ---------------- */
  const AUTH_KEY = "stelnote_chzzk_user";
  const TOKEN_KEY = "stelnote_admin_token";
  const OWNER_KEY = "stelnote_owner_device";
  const AUTH_LOGIN = "https://stelnote-auth.stelnote.workers.dev/auth/login";
  const AUTH_EXCHANGE = "https://stelnote-auth.stelnote.workers.dev/auth/exchange";
  const CODE_KEY = "#auth_code=";
  let authNode = $("#chzzkAuth");
  let authPending = false;

  // 로그인 콜백이 URL 로 넘긴 1회용 코드를 세션으로 바꾸는 동안, 다른 스크립트는
  // 이 약속을 기다렸다가 "비로그인" 화면을 그린다. (코드가 없으면 바로 끝난다)
  window.STELNOTE = window.STELNOTE || {};
  let finishAuthReady = null;
  const authReady = new Promise(function (resolve) { finishAuthReady = resolve; });
  window.STELNOTE.authReady = authReady;

  // 브라우저 저장소가 한쪽만 비워지는 경우가 있어 localStorage·sessionStorage에 같이 남긴다.
  const memory = {};
  function storeSet(key, value) {
    memory[key] = value;
    try { localStorage.setItem(key, value); } catch (e) {}
    try { sessionStorage.setItem(key, value); } catch (e) {}
  }
  function storeGet(key) {
    try {
      const v = localStorage.getItem(key);
      if (v != null) return v;
    } catch (e) {}
    try {
      const v = sessionStorage.getItem(key);
      if (v != null) return v;
    } catch (e) {}
    return Object.prototype.hasOwnProperty.call(memory, key) ? memory[key] : null;
  }
  function storeDel(key) {
    delete memory[key];
    try { localStorage.removeItem(key); } catch (e) {}
    try { sessionStorage.removeItem(key); } catch (e) {}
  }

  function readToken() {
    return storeGet(TOKEN_KEY) || "";
  }
  function saveToken(token) {
    if (token) storeSet(TOKEN_KEY, token);
    else storeDel(TOKEN_KEY);
  }

  /* 주인 기기 표시 ---------------------------------------------------------
     관리자로 한 번 들어온 기기는 계속 주인 기기로 남긴다. 관리자 토큰이 없어진
     뒤(로그아웃·새 탭·토큰 만료)에도 이 기기의 방문·로그인은 통계에 넣지 않는다. */
  function markOwnerDevice() {
    if (storeGet(OWNER_KEY) !== "1") storeSet(OWNER_KEY, "1");
  }
  function isOwnerDevice() {
    if (storeGet(OWNER_KEY) === "1" || readToken()) return true;
    const u = readUser();
    return !!(u && u.adminToken);
  }
  if (readToken()) markOwnerDevice();

  function readUser() {
    try {
      const u = JSON.parse(storeGet(AUTH_KEY) || "null");
      if (u && typeof u === "object" && typeof u.nickname === "string" && u.nickname) {
        // 관리자 토큰은 따로도 보관해 둔다. 사용자 정보가 다시 저장되며 토큰만 빠져도 관리자 상태가 유지되도록.
        const saved = readToken();
        if (!u.adminToken && saved) u.adminToken = saved;
        else if (u.adminToken && u.adminToken !== saved) saveToken(u.adminToken);
        return u;
      }
    } catch (e) {}
    return null;
  }
  function saveUser(u) {
    storeSet(AUTH_KEY, JSON.stringify(u));
  }
  function dropUser() {
    storeDel(AUTH_KEY);
    saveToken("");
  }
  // 관리자 권한만 놓는다(사용자 로그인은 그대로).
  function dropAdmin() {
    saveToken("");
    const u = readUser();
    if (u && u.adminToken) {
      try { delete u.adminToken; saveUser(u); } catch (e) {}
    }
    try { storeDel("stelnote_admin_state"); } catch (e) {}
    document.dispatchEvent(new CustomEvent("stelnote:auth", { detail: readUser() }));
  }
  // 팔로우·구독 조회에 붙는 인증 머리말. 세션에 userToken 이 없으면 빈 값이고, 서버가 401 로 돌려준다.
  function authHeaders() {
    const u = readUser();
    const token = (u && typeof u.userToken === "string" && u.userToken) || "";
    return token ? { Authorization: "Bearer " + token } : {};
  }
  function loginHref() {
    return AUTH_LOGIN + "?returnTo=" + encodeURIComponent(location.origin + location.pathname + location.search);
  }

  /* ---------------- 다시 로그인 안내 ----------------
     보안 업데이트 전에 저장된 세션(userToken 없음)처럼 인증이 통하지 않을 때,
     조용히 로그아웃시키지 않고 왜 그런지 한 줄로 알린다. */
  function showAuthNote(text) {
    let bar = document.getElementById("authNote");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "authNote";
      bar.className = "auth-note";
      bar.setAttribute("role", "status");
      document.body.insertBefore(bar, document.body.firstChild);
    }
    const msg = document.createElement("p");
    msg.className = "auth-note__text";
    msg.textContent = String(text || "");
    const link = document.createElement("a");
    link.className = "auth-note__btn";
    link.rel = "nofollow";
    link.href = loginHref();
    link.textContent = "다시 로그인";
    const close = document.createElement("button");
    close.type = "button";
    close.className = "auth-note__x";
    close.setAttribute("aria-label", "안내 닫기");
    close.textContent = "×";
    close.addEventListener("click", function () { bar.remove(); });
    bar.textContent = "";
    bar.append(msg, link, close);
  }

  // 세션을 정리하고 다시 로그인하도록 안내한다.
  function relogin(message) {
    dropUser();
    renderAuth();
    showAuthNote(message || "보안 업데이트로 다시 로그인해 주세요.");
  }

  function mountAuth(node) {
    if (authNode && authNode.parentNode) authNode.parentNode.replaceChild(node, authNode);
    else {
      const actions = $(".nav__actions");
      if (!actions) return;
      actions.insertBefore(node, actions.firstChild);
    }
    authNode = node;
  }

  function authDot() {
    const dot = document.createElement("span");
    dot.className = "auth-chip__dot";
    dot.setAttribute("aria-hidden", "true");
    return dot;
  }

  /* ---------------- 내 계정 메뉴 ----------------
     로그인한 뒤 닉네임을 누르면 기록 페이지로 바로 가는 칸과 로그아웃 칸이 담긴 작은 메뉴가 열린다.
     메뉴는 하나만 뜨고, 바깥을 누르거나 Esc를 누르면 닫힌다. */
  let authMenu = null;
  document.addEventListener("click", (e) => {
    if (authMenu && !authMenu.wrap.contains(e.target)) authMenu.close();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !authMenu) return;
    const chip = authMenu.chip;
    authMenu.close();
    chip.focus();
  });

  function authMenuItem(tag, icon, text, extraClass) {
    const el = document.createElement(tag);
    el.className = "auth-menu__item" + (extraClass ? " " + extraClass : "");
    el.setAttribute("role", "menuitem");
    const mark = document.createElement("span");
    mark.className = "auth-menu__ico";
    mark.setAttribute("aria-hidden", "true");
    mark.textContent = icon;
    const label = document.createElement("span");
    label.className = "auth-menu__text";
    label.textContent = text;
    el.append(mark, label);
    return el;
  }

  function authMenuFor(user) {
    const wrap = document.createElement("div");
    wrap.className = "auth-menu";

    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "auth-chip auth-chip--on";
    chip.id = "chzzkAuth";
    chip.setAttribute("aria-haspopup", "menu");
    chip.setAttribute("aria-expanded", "false");
    chip.title = user.nickname + " 님 · 누르면 계정 메뉴";
    chip.setAttribute("aria-label", user.nickname + " 님으로 로그인됨. 누르면 계정 메뉴");
    const label = document.createElement("span");
    label.className = "auth-chip__label";
    label.textContent = user.nickname + " 님";
    chip.append(authDot(), label);

    const menu = document.createElement("div");
    menu.className = "auth-menu__list";
    menu.setAttribute("role", "menu");
    menu.setAttribute("aria-label", "계정 메뉴");
    menu.hidden = true;

    if (!root.hasAttribute("data-records-page")) {
      const toRecords = authMenuItem("a", "📋", recordsTitle());
      toRecords.href = "records.html";
      toRecords.addEventListener("click", () => close());
      menu.appendChild(toRecords);
    }
    const out = authMenuItem("button", "🚪", "로그아웃", "auth-menu__item--out");
    out.type = "button";
    out.addEventListener("click", () => {
      close();
      if (!window.confirm(user.nickname + " 님, 치지직 로그아웃할까요?")) return;
      dropUser();
      renderAuth();
    });
    menu.appendChild(out);

    wrap.append(chip, menu);

    function open() {
      if (authMenu && authMenu.wrap !== wrap) authMenu.close();
      menu.hidden = false;
      chip.setAttribute("aria-expanded", "true");
      chip.classList.add("is-open");
      const first = menu.querySelector(".auth-menu__item");
      if (first) first.focus();
      authMenu = { wrap: wrap, chip: chip, close: close };
    }
    function close() {
      if (menu.hidden) return;
      menu.hidden = true;
      chip.setAttribute("aria-expanded", "false");
      chip.classList.remove("is-open");
      if (authMenu && authMenu.wrap === wrap) authMenu = null;
    }

    chip.addEventListener("click", (e) => {
      e.stopPropagation();
      if (menu.hidden) open();
      else { close(); chip.focus(); }
    });

    return wrap;
  }

  function renderAuth() {
    if (!authNode) return;
    if (authMenu) authMenu.close();
    const user = readUser();
    document.dispatchEvent(new CustomEvent("stelnote:auth", { detail: user }));
    if (!user) {
      const link = document.createElement("a");
      link.className = "auth-chip";
      link.id = "chzzkAuth";
      link.href = loginHref();
      link.rel = "nofollow";
      link.title = "치지직 계정으로 로그인";
      const label = document.createElement("span");
      label.className = "auth-chip__label";
      label.textContent = "치지직 로그인";
      link.append(authDot(), label);
      mountAuth(link);
      return;
    }
    mountAuth(authMenuFor(user));
  }

  /* ---------------- 사이트 오류 알림 ----------------
     처리되지 않은 JS 오류만 운영자에게 알린다. 한 세션에 최대 3건, 메시지·페이지 경로만 보낸다.
     (닉네임·토큰·주소 쿼리 등 개인정보는 보내지 않고, 내부 네트워크 취소는 오류로 치지 않는다) */
  const ERR_API = "https://stelnote-auth.stelnote.workers.dev/api/log-error";
  const ERR_KEY = "stelnote_err_sent";
  let errSent = 0;
  try { errSent = Number(sessionStorage.getItem(ERR_KEY) || 0) || 0; } catch (e) { errSent = 0; }

  function reportError(kind, message) {
    const msg = String(message == null ? "" : message).replace(/\s+/g, " ").trim().slice(0, 200);
    if (!msg) return;
    if (/^(Failed to fetch|NetworkError|Load failed|The operation was aborted|AbortError|QuotaExceededError)/i.test(msg)) return;
    if (errSent >= 3) return;
    errSent += 1;
    try { sessionStorage.setItem(ERR_KEY, String(errSent)); } catch (e) {}
    try {
      fetch(ERR_API, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind: kind, message: msg, page: location.pathname }),
        mode: "cors",
        cache: "no-store",
        credentials: "omit",
        keepalive: true,
      }).catch(function () {});
    } catch (e) {}
  }

  window.addEventListener("error", function (e) {
    // 이미지·스크립트 로드 실패(message 없음)는 오류가 아니라서 뺄다
    if (!e || !e.message) return;
    reportError("error", e.message);
  });
  window.addEventListener("unhandledrejection", function (e) {
    const r = e && e.reason;
    const msg = r && (r.message || (typeof r.toString === "function" ? r.toString() : "")) || (r ? String(r) : "");
    reportError("promise", msg);
  });

  /* ---------------- 접속 수 세기 (익명 숫자만) ----------------
     서버에는 방문·로그인 횟수만 넘긴다. 누가 왔는지(닉네임·채널 ID)는 보내지 않는다.
     사이트 주인(관리자 토큰을 든 브라우저)의 방문·로그인은 집계에서 뺀다. */
  const STATS_HIT = "https://stelnote-auth.stelnote.workers.dev/api/stats/hit";
  const VISIT_KEY = "stelnote_visit_counted";

  function countHit(type) {
    if (isOwnerDevice() || navigator.webdriver) return; // 주인 기기의 방문·로그인은 세지 않는다(서버도 한 번 더 거른다).
    try {
      fetch(STATS_HIT, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type: type }),
        mode: "cors",
        cache: "no-store",
        credentials: "omit",
        keepalive: true,
      }).catch(function () {});
    } catch (e) {}
  }

  // 한 세션에 한 번만 '방문'으로 센다(새로고침·페이지 이동은 세지 않음).
  (function countVisit() {
    let seen = false;
    try { seen = !!sessionStorage.getItem(VISIT_KEY); } catch (e) { seen = false; }
    if (seen) return;
    try { sessionStorage.setItem(VISIT_KEY, "1"); } catch (e) {}
    countHit("visit");
  })();

  /* ---------------- 로그인 콜백 — 1회용 코드 교환 --------------
     서버는 세션을 URL 해시에 싣지 않고 `#auth_code=<한 번만 쓰는 코드>`만 넘긴다.
     여기서 곧바로 주소창에서 지우고, 코드를 세션으로 바꿔 저장한다(60초·1회용). */
  (function takeAuthCode() {
    const hash = location.hash || "";
    if (hash.indexOf(CODE_KEY) !== 0) { finishAuthReady(); return; }
    const code = hash.slice(CODE_KEY.length).trim();
    authPending = true;
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    if (!code) { finishAuthReady(); return; }

    fetch(AUTH_EXCHANGE, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code: code }),
      mode: "cors",
      cache: "no-store",
      credentials: "omit",
    })
      .then((res) =>
        res.json().then((body) => ({ ok: res.ok, status: res.status, body: body }))
          .catch(() => ({ ok: false, status: res.status, body: null }))
      )
      .then((r) => {
        const s = r.ok && r.body && r.body.ok ? r.body.session : null;
        if (!s || typeof s.nickname !== "string" || !s.nickname) {
          authPending = false;
          showAuthNote("로그인 정보를 받아오지 못했어요. 다시 로그인해 주세요.");
          renderAuth();
          return;
        }
        const saved = {
          channelId: String(s.channelId || ""),
          channelName: String(s.channelName || ""),
          nickname: String(s.nickname),
        };
        if (typeof s.userToken === "string" && s.userToken) saved.userToken = s.userToken;
        if (typeof s.adminToken === "string" && s.adminToken) {
          saved.adminToken = s.adminToken;
          saveToken(s.adminToken);
          markOwnerDevice();
        }
        saveUser(saved);
        authPending = false;
        if (!saved.adminToken) countHit("login"); // 관리자 본인 로그인은 통계에서 뺀다
        renderAuth();
      })
      .catch(() => {
        authPending = false;
        showAuthNote("로그인 정보를 받아오지 못했어요. 다시 로그인해 주세요.");
        renderAuth();
      })
      .then(() => { finishAuthReady(); });
  })();

  // 코드 교환 중에는 "로그인" 버튼을 잠깐 감추고, 끝난 뒤 상태를 그린다.
  if (!authPending) renderAuth();

  /* ---------------- live status (ON AIR) ---------------- */
  // 모든 페이지가 한 번만 불러 쓰는 생방송 상태. 결과는 stelnote:live 이벤트로 알린다.
  const LIVE_API = "https://stelnote-auth.stelnote.workers.dev/live";
  let livePromise = null;
  let lastLive = null;

  function paintNavLive(data) {
    lastLive = data || null;
    const n = data && data.live ? data.live.length : 0;
    $$("[data-live-nav]").forEach((a) => {
      const badge = $(".live-badge", a);
      if (badge) {
        badge.textContent = n > 0 ? String(n) : "";
        badge.classList.toggle("is-on", n > 0);
      }
      const base = a.getAttribute("data-live-nav") || "라이브";
      a.setAttribute("aria-label", n > 0 ? base + " · 지금 " + n + "명 방송 중" : base);
    });
  }

  /* ---------------- 생방송 경과 시간 ----------------
     치지직 openDate 는 "2026-12-03 21:30:28"(KST, 오프셋 없음) 형식이라
     Safari 의 new Date() 가 읽지 못한다. 직접 계산하고, 기기 시계 오차를 피하려고
     서버가 확인한 시각(checkedAt)과의 차이로 한 번만 구한 뒤로는 흐른 시간만 더한다. */
  const LIVE_OPEN = new Map();
  let liveStampAt = 0;

  function parseOpen(stamp) {
    const m = /^([0-9]{4})-([0-9]{2})-([0-9]{2})[ T]([0-9]{2}):([0-9]{2})(?::([0-9]{2}))?/.exec(String(stamp || ""));
    if (!m) return NaN;
    return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]) - 9, Number(m[5]), Number(m[6] || 0));
  }

  function checkedMs(value) {
    const raw = String(value || "");
    return /(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw) ? Date.parse(raw) : parseOpen(raw);
  }

  function stampUptime(live, checkedAt) {
    LIVE_OPEN.clear();
    liveStampAt = Date.now();
    const checked = checkedMs(checkedAt);
    (live || []).forEach((row) => {
      if (!row || !row.id) return;
      const open = parseOpen(row.openDate);
      if (!isFinite(open)) return;
      const base = (isFinite(checked) ? checked : Date.now()) - open;
      if (base >= 0) LIVE_OPEN.set(row.id, base);
    });
  }

  function liveElapsed(id) {
    const base = LIVE_OPEN.get(id);
    if (base == null) return null;
    return base + Math.max(0, Date.now() - liveStampAt);
  }

  function uptimeLabel(ms, long) {
    if (ms == null) return "";
    const min = Math.floor(ms / 60000);
    const lang = (window.STELNOTE && window.STELNOTE.i18n && window.STELNOTE.i18n.lang()) || "ko";
    if (min < 1) {
      if (long) {
        if (lang === "ja") return "配信中 · たった今スタート";
        if (lang === "en") return "live · just started";
        return "방금 시작했어요";
      }
      return lang === "ja" ? "たった今" : lang === "en" ? "just started" : "방금 시작";
    }
    const h = Math.floor(min / 60);
    const m = min % 60;
    let text;
    if (lang === "ja") text = h ? h + "時間" + (m ? m + "分" : "") + "経過" : m + "分経過";
    else if (lang === "en") text = h ? h + "h " + (m ? m + "m " : "") + "in" : m + "m in";
    else text = h ? h + "시간 " + (m ? m + "분" : "") + "째" : m + "분째";
    if (!long) return text;
    if (lang === "ja") return "配信中 " + text;
    if (lang === "en") return "live for " + text;
    return text + " 방송 중";
  }

  let livePending = false;
  function loadLive(force) {
    if (livePending) return livePromise;
    if (!livePromise || force) {
      livePending = true;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      livePromise = fetch(LIVE_API, { cache: force ? "no-store" : "default", signal: controller.signal })
        .then((res) => {
          if (!res.ok) throw new Error("HTTP " + res.status);
          return res.json();
        })
        .then((data) => {
          if (!data || !Array.isArray(data.live)) throw new Error("Invalid live response");
          const payload = { ...data };
          payload.live = data.live.filter((row) => row && row.id);
          if (payload.live.length !== data.live.length) payload.ok = false;
          payload.schedules = Array.isArray(data.schedules)
            ? data.schedules.filter((row) => row && typeof row.start === "string") : [];
          stampUptime(payload.live, payload.checkedAt);
          document.dispatchEvent(new CustomEvent("stelnote:live", { detail: payload }));
          return payload;
        })
        .catch(() => {
          const payload = { ok: false, live: [], schedules: [] };
          document.dispatchEvent(new CustomEvent("stelnote:live", { detail: payload }));
          return payload;
        })
        .finally(() => { clearTimeout(timeout); livePending = false; });
    }
    return livePromise;
  }

  window.STELNOTE = window.STELNOTE || {};
  window.STELNOTE.loadLive = loadLive;
  window.STELNOTE.LIVE_API = LIVE_API;
  window.STELNOTE.liveUptime = { of: liveElapsed, label: uptimeLabel, stamp: stampUptime };
  window.STELNOTE.getUser = readUser;
  window.STELNOTE.getToken = readToken;
  window.STELNOTE.markOwnerDevice = markOwnerDevice;
  window.STELNOTE.isOwnerDevice = isOwnerDevice;
  window.STELNOTE.setToken = saveToken;
  window.STELNOTE.authHeaders = authHeaders;
  window.STELNOTE.relogin = relogin;
  window.STELNOTE.dropAdmin = dropAdmin;
  window.STELNOTE.showAuthNote = showAuthNote;
  window.STELNOTE.store = { get: storeGet, set: storeSet, del: storeDel };
  window.STELNOTE.status = { paint: paintFootStatus, state: () => footState };
  window.STELNOTE.fav = {
    get: () => readFav(),
    set: (id) => setFav(id),
    open: () => {
      const btn = $("#favBtn");
      if (openFavPop) openFavPop(true);
      if (btn) btn.focus();
    }
  };
  window.STELNOTE.ddayBar = { get: readDdayBar, set: writeDdayBar };
  window.STELNOTE.theme = {
    get: () => themeMode,
    theme: () => root.getAttribute("data-theme") || "dark",
    set: (mode) => setThemeMode(mode)
  };
  window.STELNOTE.applySiteConfig = applySiteConfig;
  window.STELNOTE.activeNotice = activeNotice;
  window.STELNOTE.NAV_DEFAULT = NAV_DEFAULT;
  window.STELNOTE.loginHref = loginHref;

  /* ---------------- 푸터 실시간 상태 ----------------
     /live 가 정상 응답하면 초록 불, 실패하면 주황 불로 바뀐다. 네 페이지 푸터 공통. */
  let footState = "wait";
  let footEl = null;

  function buildFootStatus() {
    if (footEl) return;
    const inner = $(".foot__inner");
    if (!inner) return;
    const el = document.createElement("p");
    el.className = "foot__status";
    el.id = "footStatus";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    el.dataset.state = footState;
    el.innerHTML = '<span class="foot__status-dot" aria-hidden="true"></span><span class="foot__status-text"></span>';
    const links = $(".foot__links", inner);
    if (links && links.parentNode === inner) inner.insertBefore(el, links);
    else inner.appendChild(el);
    footEl = el;
    paintFootStatus(footState);
  }

  function paintFootStatus(state) {
    if (state) footState = state;
    if (!footEl) return;
    footEl.dataset.state = footState;
    const text = $(".foot__status-text", footEl);
    if (text) text.textContent = navText(footState === "ok" ? "실시간 정상 작동 중" : "연결 확인 중");
  }

  buildFootStatus();
  document.addEventListener("DOMContentLoaded", buildFootStatus);
  document.addEventListener("stelnote:live", (e) => {
    const d = (e && e.detail) || {};
    paintFootStatus(d.ok === true ? "ok" : "fail");
  });
  // 응답이 아예 오지 않는 경우에도 "확인 중"에 머물지 않게 한다.
  setTimeout(function () { if (footState === "wait") paintFootStatus("fail"); }, 12000);

  document.addEventListener("stelnote:live", (e) => paintNavLive(e.detail));
  loadLive();

  /* ---------------- 방송 알림 (PWA · 브라우저 알림) ----------------
     라이브 페이지에서 켜 둔 최애 멤버가 새로 방송을 시작하면 브라우저 알림을 띄운다.
     사이트를 열어 둔 동안에만 60초마다 확인하고, 이미 알린 방송은 openDate 로 구분해 다시 알리지 않는다. */
  const ALERT_KEY = "stellive-portal-live-alert";
  const ALERT_SEEN_KEY = "stellive-portal-live-seen";

  function readAlert() {
    try {
      const v = JSON.parse(localStorage.getItem(ALERT_KEY) || "null");
      if (v && typeof v === "object") {
        return { on: !!v.on, members: Array.isArray(v.members) ? v.members.filter((x) => typeof x === "string") : [] };
      }
    } catch (e) {}
    return { on: false, members: [] };
  }
  function writeAlert(next) {
    const value = { on: !!(next && next.on), members: (next && next.members) || [] };
    try { localStorage.setItem(ALERT_KEY, JSON.stringify(value)); } catch (e) {}
    document.dispatchEvent(new CustomEvent("stelnote:alert", { detail: value }));
    return value;
  }
  function notificationState() {
    // 아이폰 사파리 일반 탭처럼 window.Notification 자체가 없는 곳은 unsupported.
    const api = window.Notification;
    if (typeof api === "function" && typeof api.permission === "string") return api.permission;
    return "unsupported";
  }
  function readSeen() {
    try {
      const v = JSON.parse(localStorage.getItem(ALERT_SEEN_KEY) || "null");
      if (v && typeof v === "object" && v.live && typeof v.live === "object") return v;
    } catch (e) {}
    return null;
  }
  function writeSeen(live) {
    try { localStorage.setItem(ALERT_SEEN_KEY, JSON.stringify({ live: live, at: Date.now() })); } catch (e) {}
  }

  function alertText(row) {
    const i18n = window.STELNOTE && window.STELNOTE.i18n;
    const lang = i18n && typeof i18n.lang === "function" ? i18n.lang() : "ko";
    const suffix = lang === "ja" ? " 配信開始！" : lang === "en" ? " is live!" : " 방송 시작!";
    return "🔴 " + (row.name || "") + suffix;
  }

  function pushLiveAlert(row) {
    const title = alertText(row);
    const body = String(row.title || "") + (row.viewers ? " · 👀 " + Number(row.viewers).toLocaleString() : "");
    const options = {
      body: body,
      icon: "assets/img/icon-192.png",
      badge: "assets/img/icon-192.png",
      tag: "stelnote-live-" + row.id,
      data: { url: "live.html#onair" },
    };
    if (navigator.serviceWorker && navigator.serviceWorker.ready) {
      navigator.serviceWorker.ready
        .then((reg) => reg.showNotification(title, options))
        .catch(() => {
          try { new Notification(title, options); } catch (e) {}
        });
      return;
    }
    try {
      const n = new Notification(title, options);
      n.onclick = function () { try { window.focus(); location.href = "live.html#onair"; } catch (e) {} };
    } catch (e) {}
  }

  function checkLiveAlerts(payload) {
    if (!payload || payload.ok === false || !Array.isArray(payload.live)) return;
    const settings = readAlert();
    const live = (payload && payload.live) || [];
    const next = {};
    live.forEach((row) => { if (row && row.id) next[row.id] = String(row.openDate || ""); });

    const prev = readSeen();
    if (!prev) {
      writeSeen(next);
      return;
    }
    if (settings.on && notificationState() === "granted") {
      const picked = settings.members.length ? settings.members : null;
      live.forEach((row) => {
        if (!row || !row.id) return;
        if (picked && picked.indexOf(row.id) === -1) return;
        const before = prev.live[row.id];
        const now = String(row.openDate || "");
        if (before === undefined || (now && before !== now)) pushLiveAlert(row);
      });
    }
    writeSeen(next);
  }

  window.STELNOTE.liveAlert = {
    get: readAlert,
    set: writeAlert,
    state: notificationState,
    request: function () {
      if (notificationState() === "unsupported") return Promise.resolve("unsupported");
      const api = window.Notification;
      if (api.permission !== "default") return Promise.resolve(api.permission);
      // 최신 브라우저는 Promise 를, 예전 사파리는 콜백만 받는다.
      try {
        return new Promise(function (resolve) {
          var done = function (state) { resolve(state || api.permission || "default"); };
          var ret = api.requestPermission(done);
          if (ret && typeof ret.then === "function") ret.then(done, function () { done("default"); });
        });
      } catch (e) {
        return Promise.resolve("default");
      }
    },
    checkNow: function (data) {
      if (data) { checkLiveAlerts(data); return; }
      loadLive(true); // stelnote:live에서 한 번만 처리
    },
  };

  document.addEventListener("stelnote:live", (e) => checkLiveAlerts(e.detail));

  /* ---------------- 오늘 방송 관측 기록 ----------------
     라이브 페이지의 오늘 타임라인이 쓸 수 있게, 이 브라우저가 본 생방송의 시작 시각과
     마지막으로 본 시각을 날짜별로 남긴다. 값은 이 기기에만 있고(7일 뒤 정리) 서버로 보내지 않는다. */
  const LIVE_LOG_KEY = "stelnote-live-log";

  function kstStampOf(ms) {
    const d = new Date((isFinite(ms) ? ms : Date.now()) + 9 * 3600000);
    const p = (n) => String(n).padStart(2, "0");
    return d.getUTCFullYear() + "-" + p(d.getUTCMonth() + 1) + "-" + p(d.getUTCDate()) +
      "T" + p(d.getUTCHours()) + ":" + p(d.getUTCMinutes()) + ":" + p(d.getUTCSeconds());
  }

  function recordLiveLog(payload) {
    const live = (payload && payload.live) || [];
    if (!live.length) return;
    const checked = checkedMs(payload && payload.checkedAt);
    const nowStamp = kstStampOf(checked);
    let log = {};
    try { log = JSON.parse(localStorage.getItem(LIVE_LOG_KEY) || "{}") || {}; } catch (e) { log = {}; }
    let changed = false;
    live.forEach((row) => {
      if (!row || !row.id) return;
      const start = String(row.openDate || "").slice(0, 19).replace(" ", "T") || nowStamp;
      const day = start.slice(0, 10);
      if (!day) return;
      const bucket = log[day] || (log[day] = {});
      const prev = bucket[row.id];
      const same = prev && prev.start === start;
      const entry = same ? { ...prev } : {
        id: row.id,
        member: String(row.member || ""),
        name: String(row.name || row.member || row.id),
        color: String(row.color || ""),
        title: String(row.title || ""),
        url: String(row.url || ""),
        start: start
      };
      entry.last = nowStamp;
      if (row.title) entry.title = String(row.title);
      if (!same || entry.last !== (prev && prev.last) || entry.title !== (prev && prev.title)) {
        bucket[row.id] = entry;
        changed = true;
      }
    });
    const limit = kstStampOf(Date.now() - 7 * 86400000).slice(0, 10);
    Object.keys(log).forEach((day) => { if (day < limit) { delete log[day]; changed = true; } });
    if (!changed) return;
    try { localStorage.setItem(LIVE_LOG_KEY, JSON.stringify(log)); } catch (e) {}
    document.dispatchEvent(new CustomEvent("stelnote:livelog", { detail: log }));
  }

  window.STELNOTE.liveLog = {
    read: function (day) {
      try {
        const log = JSON.parse(localStorage.getItem(LIVE_LOG_KEY) || "{}") || {};
        const bucket = log[day || kstStampOf().slice(0, 10)];
        return bucket && typeof bucket === "object" ? bucket : {};
      } catch (e) { return {}; }
    },
    stamp: kstStampOf
  };

  document.addEventListener("stelnote:live", (e) => recordLiveLog(e.detail));

  // 사이트를 열어 둔 동안 60초마다 한 번씩 새 방송을 살핀다(탭이 숨겨져 있으면 쉼).
  (function pollLiveAlerts() {
    setInterval(function () {
      if (document.hidden) return;
      if (!readAlert().on) return;
      if (notificationState() !== "granted") return;
      loadLive(true).catch(function () {});
    }, 60000);
  })();

  document.addEventListener("stelnote:lang", () => {
    applyNavLabels(siteNavLabels);
    paintFootStatus();
    $$("[data-records-nav]").forEach((a) => {
      if (!siteNavLabels || !siteNavLabels.records) a.textContent = navText(recordsTitle());
    });
    if (root.hasAttribute("data-records-page")) document.title = recordsDocTitle(recordsTitle());
  });

  /* ---------------- nav · progress · section spy ---------------- */
  const nav = $("#nav");
  const progress = $("#progress");
  const links = $$(".nav__links a");
  const spyLinks = links.filter((a) => (a.getAttribute("href") || "").charAt(0) === "#");

  function onScroll() {
    const y = window.scrollY || window.pageYOffset || 0;
    if (nav) nav.classList.toggle("is-scrolled", y > 12);
    if (progress) {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = (h > 0 ? (y / h) * 100 : 0) + "%";
    }
    if (spyLinks.length) {
      let current = "";
      spyLinks.forEach((a) => {
        const el = document.getElementById(a.getAttribute("href").slice(1));
        if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.35) current = a.getAttribute("href").slice(1);
      });
      spyLinks.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === "#" + current));
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const menuBtn = $("#menuBtn");
  if (nav && menuBtn) {
    menuBtn.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
    });
    links.forEach((a) => a.addEventListener("click", () => {
      nav.classList.remove("is-open");
      menuBtn.setAttribute("aria-expanded", "false");
    }));
  }

  /* ---------------- reveal ---------------- */
  const io = "IntersectionObserver" in window
    ? new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
        });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 })
    : null;

  $$(".reveal").forEach((el, i) => {
    el.style.transitionDelay = Math.min(i % 6, 5) * 45 + "ms";
    if (io) io.observe(el); else el.classList.add("is-in");
  });

  /* ---------------- starfield ---------------- */
  (function starfield() {
    const canvas = $("#starfield");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, dpr = 1, stars = [], shooting = [], raf = 0;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(240, Math.max(80, (w * h) / 11000)));
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 1.25 + 0.25,
        a: Math.random() * 0.6 + 0.15,
        sp: Math.random() * 0.02 + 0.004,
        ph: Math.random() * Math.PI * 2,
        hue: Math.random()
      }));
    }

    function draw(t) {
      ctx.clearRect(0, 0, w, h);
      stars.forEach((s) => {
        const tw = reduce ? s.a : s.a + Math.sin(t * 0.0012 * (1 + s.sp * 30) + s.ph) * 0.28;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle =
          s.hue > 0.88 ? "rgba(244,165,194," + tw + ")" :
          s.hue > 0.74 ? "rgba(169,229,255," + tw + ")" :
          s.hue > 0.62 ? "rgba(200,190,255," + tw + ")" :
          "rgba(255,255,255," + tw + ")";
        ctx.fill();
      });

      if (!reduce) {
        if (Math.random() < 0.0035 && shooting.length < 2) {
          shooting.push({ x: Math.random() * w, y: Math.random() * h * 0.5, len: 90 + Math.random() * 90, life: 1, vx: 3.4 + Math.random() * 2, vy: 1.5 + Math.random() * 1.2 });
        }
        shooting.forEach((sh, i) => {
          sh.x += sh.vx; sh.y += sh.vy; sh.life -= 0.012;
          const g = ctx.createLinearGradient(sh.x, sh.y, sh.x - sh.len, sh.y - sh.len * 0.42);
          g.addColorStop(0, "rgba(255,255,255," + Math.max(sh.life, 0) + ")");
          g.addColorStop(1, "rgba(255,255,255,0)");
          ctx.strokeStyle = g;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(sh.x, sh.y);
          ctx.lineTo(sh.x - sh.len, sh.y - sh.len * 0.42);
          ctx.stroke();
          if (sh.life <= 0 || sh.x > w + 120 || sh.y > h + 120) shooting.splice(i, 1);
        });
      }
      if (!reduce) raf = requestAnimationFrame(draw);
    }

    resize();
    window.addEventListener("resize", debounce(() => {
      resize();
      if (reduce) draw(0);
    }, 180));
    if (reduce) draw(0);
    else raf = requestAnimationFrame(draw);

    document.addEventListener("visibilitychange", () => {
      if (reduce) return;
      if (document.hidden) cancelAnimationFrame(raf);
      else raf = requestAnimationFrame(draw);
    });
  })();

  /* ---------------- 홈 화면 앱 (PWA) ----------------
     sw.js 는 정적 파일만 캐시한다. 등록에 실패해도 사이트는 평소대로 동작한다. */
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    });
  }

  /* ---------------- 업데이트 기록 ?ver= 바로가기 ----------------
     통합 검색에서 버전을 고르면 `updates.html?ver=1.7.0` 으로 오는데,
     그 버전 카드로 이동해 잠깐 강조해 준다. */
  (function focusRelease() {
    let ver = "";
    try { ver = new URLSearchParams(location.search).get("ver") || ""; } catch (e) { return; }
    const want = ver.replace(/^v/i, "").trim();
    if (!want) return;
    const tag = Array.from(document.querySelectorAll(".rel__version")).find(
      (el) => String(el.textContent || "").replace(/^v/i, "").trim() === want
    );
    const card = tag && tag.closest(".rel");
    if (!card) return;
    setTimeout(function () {
      card.scrollIntoView({ behavior: "smooth", block: "center" });
      card.classList.add("is-flash");
      setTimeout(function () { card.classList.remove("is-flash"); }, 2400);
    }, 160);
  })();

  /* ---------------- 모바일 탭 좌우 스와이프 -------------
     하단 빠른 메뉴의 탭 페이지를 손가락으로 좌우로 밀어 옮긴다.
     표·시간표처럼 옆으로 스크롤하는 곳과 입력창, 열려 있는 창은 건드리지 않는다. */
  (function tabSwipe() {
    const qnav = $(".qnav");
    if (!qnav) return;
    const items = $$(".qnav__item", qnav);
    if (items.length < 2) return;
    const MIN_DX = 70;
    const MAX_MS = 1200;
    const SWIPE_KEY = "stelnote-tab-swipe";

    (function playEnter() {
      let dir = "";
      try {
        dir = sessionStorage.getItem(SWIPE_KEY) || "";
        if (dir) sessionStorage.removeItem(SWIPE_KEY);
      } catch (e) {}
      if (dir !== "next" && dir !== "prev") return;
      const cls = dir === "next" ? "tab-enter-next" : "tab-enter-prev";
      root.classList.add(cls);
      setTimeout(() => root.classList.remove(cls), 420);
    })();

    function tabIndex() {
      const page = root.getAttribute("data-page") || "";
      let key = page;
      if (page === "home" && location.hash === "#song") key = "song";
      let idx = items.findIndex((a) => a.getAttribute("data-qnav") === key);
      if (idx < 0) {
        const here = qnav.querySelector(".qnav__item.is-here");
        if (here) idx = items.indexOf(here);
      }
      return idx;
    }
    function sideScrollable(el) {
      let n = el && el.nodeType === 1 ? el : null;
      while (n && n !== document.body && n !== document.documentElement) {
        if (n.scrollWidth > n.clientWidth + 4) {
          const ox = window.getComputedStyle(n).overflowX;
          if (ox === "auto" || ox === "scroll" || ox === "overlay") return true;
        }
        n = n.parentElement;
      }
      return false;
    }
    function blocked(el) {
      if (!el || el.nodeType !== 1) return false;
      if (el.closest("input, textarea, select, [contenteditable], [contenteditable='true']")) return true;
      if (el.closest("[data-swipe-ignore], .mini, .player__video, .qnav__item")) return true;
      if (document.querySelector(".modal:not([hidden]), .search:not([hidden]), .fav-pop:not([hidden]), .fb:not([hidden]), .admin-modal:not([hidden])")) return true;
      return sideScrollable(el);
    }

    let tracking = false, decided = 0, sx = 0, sy = 0, started = 0, guardUntil = 0;

    document.addEventListener("touchstart", (e) => {
      tracking = false;
      decided = 0;
      if (e.touches.length !== 1) return;
      if (!window.matchMedia || !window.matchMedia("(max-width: 860px)").matches) return;
      const t = e.touches[0];
      if (blocked(e.target)) return;
      tracking = true;
      sx = t.clientX;
      sy = t.clientY;
      started = Date.now();
    }, { passive: true });

    document.addEventListener("touchmove", (e) => {
      if (!tracking) return;
      if (e.touches.length !== 1) { tracking = false; return; }
      const t = e.touches[0];
      const dx = t.clientX - sx, dy = t.clientY - sy;
      if (decided) return;
      if (Math.abs(dy) > 12 && Math.abs(dy) >= Math.abs(dx)) { tracking = false; return; }
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.25) decided = dx < 0 ? 1 : -1;
    }, { passive: true });

    document.addEventListener("touchend", (e) => {
      if (!tracking) return;
      tracking = false;
      const t = e.changedTouches && e.changedTouches[0];
      if (!t || !decided) return;
      const dx = t.clientX - sx, dy = t.clientY - sy;
      const elapsed = Date.now() - started;
      if (Math.abs(dx) < MIN_DX) return;
      if (Math.abs(dx) <= Math.abs(dy) * 1.4) return;
      if (elapsed > MAX_MS) return;
      const cur = tabIndex();
      if (cur < 0) return;
      const nextIdx = cur + (decided > 0 ? 1 : -1);
      if (nextIdx < 0 || nextIdx >= items.length) return;
      const href = items[nextIdx].getAttribute("href") || "";
      if (!href) return;
      guardUntil = Date.now() + 450;
      try { sessionStorage.setItem(SWIPE_KEY, decided > 0 ? "next" : "prev"); } catch (err) {}
      location.href = href;
    }, { passive: true });

    document.addEventListener("touchcancel", () => { tracking = false; decided = 0; }, { passive: true });

    document.addEventListener("click", (e) => {
      if (!guardUntil || Date.now() > guardUntil) return;
      guardUntil = 0;
      e.preventDefault();
      e.stopPropagation();
    }, true);
  })();

  /* ---------------- utils ---------------- */
  function debounce(fn, ms) {
    let t;
    return function () {
      clearTimeout(t);
      t = setTimeout(fn, ms);
    };
  }
})();
