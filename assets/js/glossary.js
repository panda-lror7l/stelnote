/* =========================================================
   STELNOTE (스텔 노트) — glossary.js
   용어 · 밈 미니 사전 (terms.html)
   언어(KO/EN/JA) · 종류 필터 · 바로 찾기 · ★ 즐겨찾기
   ========================================================= */
(function () {
  "use strict";

  const DATA = window.STELNOTE_TERMS || { items: [] };
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const grid = $("#glosGrid");
  if (!grid) return;

  const T = (text) => {
    const i18n = window.STELNOTE && window.STELNOTE.i18n;
    return i18n && typeof i18n.t === "function" ? i18n.t(text) : text;
  };
  const langOf = () => {
    const i18n = window.STELNOTE && window.STELNOTE.i18n;
    return (i18n && typeof i18n.lang === "function" ? i18n.lang() : "ko") || "ko";
  };
  const esc = (v) =>
    String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const KIND = {
    basic: { ko: "기본", en: "Basics", ja: "基本" },
    unit: { ko: "기수 · 유닛", en: "Generation", ja: "期・ユニット" },
    fandom: { ko: "팬덤 이름", en: "Fandom name", ja: "ファンダム名" },
    live: { ko: "방송", en: "Streaming", ja: "配信" },
    meme: { ko: "밈", en: "Meme", ja: "ミーム" }
  };
  const KIND_ORDER = ["basic", "unit", "fandom", "live", "meme"];

  const items = (Array.isArray(DATA.items) ? DATA.items : []).filter((x) => x && x.id);

  let kind = "all";
  let query = "";


  const kindLabel = (k) => (KIND[k] || { ko: k })[langOf()] || (KIND[k] || { ko: k }).ko;

  function nameOf(item) {
    const lang = langOf();
    if (lang === "en") return item.en || item.ko;
    if (lang === "ja") return item.ja || item.ko;
    return item.ko;
  }

  function subName(item) {
    const lang = langOf();
    if (lang === "ko") return item.en || "";
    return item.ko || "";
  }

  function descOf(item) {
    const d = item.d || {};
    return d[langOf()] || d.ko || "";
  }

  function haystack(item) {
    const d = item.d || {};
    return [item.ko, item.en, item.ja, d.ko, d.en, d.ja, kindLabel(item.kind)].filter(Boolean).join(" ").toLowerCase();
  }

  function matches(item) {
    if (kind !== "all" && item.kind !== kind) return false;
    if (!query) return true;
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const hay = haystack(item);
    return words.every((w) => hay.indexOf(w) !== -1);
  }

  function starAttrs(item) {
    return 'data-star="g-' + esc(item.id) + '"' +
      ' data-star-name="' + esc(item.ko) + '"' +
      ' data-star-sub="' + esc(kindLabel(item.kind)) + '"' +
      ' data-star-href="terms.html#t-' + esc(item.id) + '"' +
      ' data-star-type="term"';
  }

  function card(item) {
    const sub = subName(item);
    return (
      '<article class="gcard" id="t-' + esc(item.id) + '" data-kind="' + esc(item.kind) + '">' +
        '<div class="gcard__top">' +
          '<h3 class="gcard__term">' + esc(nameOf(item)) + "</h3>" +
          (sub ? '<span class="gcard__en">' + esc(sub) + "</span>" : "") +
          '<button class="gcard__star" type="button" ' + starAttrs(item) + ' aria-label="' + esc(item.ko) + '">★</button>' +
        "</div>" +
        '<p class="gcard__desc">' + esc(descOf(item)) + "</p>" +
        '<span class="gcard__kind">' + esc(kindLabel(item.kind)) + "</span>" +
      "</article>"
    );
  }

  function paint(animate) {
    const list = items.filter(matches);
    const order = (a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind)
      || items.indexOf(a) - items.indexOf(b);
    list.sort(order);
    grid.innerHTML = list.map(card).join("");
    grid.classList.toggle("is-dim", list.length === 0);
    const empty = $("#glosEmpty");
    if (empty) empty.hidden = list.length > 0;
    const count = $("#glosCount");
    if (count) count.textContent = String(list.length);
    paintChips();
    if (window.STELNOTE && window.STELNOTE.stars) window.STELNOTE.stars.paint();
    if (animate) revealIn();
  }

  function paintChips() {
    $$("#glosKinds [data-kind]").forEach((b) => {
      const on = b.getAttribute("data-kind") === kind;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", String(on));
    });
  }

  function revealIn() {
    // 새로 그린 카드는 부드럽게 나타나게
    $$(".gcard", grid).forEach((el, i) => {
      el.style.animationDelay = Math.min(i * 14, 220) + "ms";
      el.classList.add("is-in");
    });
  }

  /* ---------------- 검색 · 필터 ---------------- */

  const input = $("#glosSearch");
  const clearBtn = $("#glosClear");

  function setQuery(value, fromInput) {
    query = String(value || "").trim();
    if (clearBtn) clearBtn.hidden = !query;
    if (input && !fromInput && input.value !== value) input.value = value;
    paint(true);
  }

  if (input) {
    input.addEventListener("input", () => setQuery(input.value, true));
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        const first = $(".gcard", grid);
        if (first) first.scrollIntoView({ behavior: "smooth", block: "center" });
      } else if (e.key === "Escape") {
        setQuery("");
        input.blur();
      }
    });
  }
  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      setQuery("");
      if (input) input.focus();
    });
  }

  const kinds = $("#glosKinds");
  if (kinds) {
    kinds.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-kind]");
      if (!btn) return;
      kind = btn.getAttribute("data-kind") || "all";
      paint(true);
    });
  }

  /* ---------------- 주소로 바로 찾기 ---------------- */

  function focusFromHash() {
    const id = String(location.hash || "").replace(/^#/, "");
    if (!id) return false;
    const el = document.getElementById(id);
    if (!el) return false;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.classList.add("is-flash");
    setTimeout(() => el.classList.remove("is-flash"), 2000);
    return true;
  }

  function readUrl() {
    let q = "";
    try {
      q = new URLSearchParams(location.search).get("q") || "";
    } catch (e) {}
    if (q) setQuery(q);
    else paint(false);
    setTimeout(focusFromHash, 60);
  }

  /* ---------------- 언어 · 즐겨찾기 변화 ---------------- */

  document.addEventListener("stelnote:lang", () => {
    paint(false);
    setTimeout(focusFromHash, 40);
  });
  document.addEventListener("stelnote:stars", () => {
    if (window.STELNOTE && window.STELNOTE.stars) window.STELNOTE.stars.paint();
  });
  window.addEventListener("hashchange", focusFromHash);

  window.STELNOTE = window.STELNOTE || {};
  window.STELNOTE.glossary = { find: setQuery, items: items };

  readUrl();
})();
