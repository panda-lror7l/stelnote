/* =========================================================
   STELNOTE (스텔 노트) — stars.js
   내 즐겨찾기(★) 퀵바
   멤버 · 곡 · 연혁 · 도구를 별표로 담아 두고 상단 퀵바에서 바로 연다.
   저장 위치는 이 브라우저(localStorage)뿐이고, 키는 stellive-portal-* 규칙을 따른다.
   ========================================================= */
(function () {
  "use strict";

  const KEY = "stellive-portal-stars";
  const MAX = 40;

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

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

  /* ---------------- 저장소 ---------------- */

  // 예전에 담아 둔 즐겨찾기 중 없어진 화면을 가리키는 것(용어 사전 · 합방 같이 보기)은 조용히 걷어 낸다.
  function isGone(item) {
    const href = String(item && item.h || "");
    if (!item) return false;
    if (item.t === "term" || /^terms\.html(?:[?#]|$)/i.test(href)) return true;
    return item.k === "l-multiview" || /^multiview\.html(?:[?#]|$)/i.test(href);
  }

  function read() {
    let list = null;
    try { list = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { list = null; }
    if (!Array.isArray(list)) return [];
    const kept = list.filter((x) => x && typeof x.k === "string" && x.k && !isGone(x)).slice(0, MAX);
    if (kept.length !== list.length) {
      try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch (e) {}
    }
    return kept;
  }

  function write(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX))); } catch (e) {}
  }

  let items = read();

  const find = (key) => items.find((x) => x.k === key) || null;
  const has = (key) => !!find(key);

  /* ---------------- 이름 표시 ---------------- */

  function memberOf(id) {
    const data = window.PORTAL_DATA || {};
    const list = Array.isArray(data.members) ? data.members.slice() : [];
    if (data.founder) list.push(data.founder);
    return list.find((m) => m && m.id === id) || null;
  }

  function displayName(item) {
    if (langOf() === "ko") return item.n || item.k;
    if (item.t === "member") {
      const m = memberOf(String(item.k).replace(/^m-/, ""));
      if (m) return m.nameEn || m.name || item.n;
    }
    return item.n || item.k;
  }

  /* ---------------- 알림 ---------------- */

  function toast(msg) {
    let el = $("#toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "toast";
      el.className = "toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("is-on", "toast--note");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove("is-on", "toast--note"), 2200);
  }

  /* ---------------- 추가 · 빼기 ---------------- */

  function announce() {
    document.dispatchEvent(new CustomEvent("stelnote:stars", { detail: { items: items.slice() } }));
  }

  function add(raw) {
    const key = String(raw && raw.k || "");
    if (!key) return;
    if (isGone(raw)) return;
    if (has(key)) return;
    if (items.length >= MAX) {
      toast(T("즐겨찾기는 " + MAX + "개까지 담을 수 있어요"));
      return;
    }
    items.push({
      k: key,
      n: String(raw.n || key),
      s: String(raw.s || ""),
      h: String(raw.h || ""),
      c: /^#[0-9a-f]{3,8}$/i.test(raw.c || "") ? raw.c : "",
      t: String(raw.t || ""),
      at: Date.now()
    });
    write(items);
    paintBar();
    paint();
    announce();
    toast(T("★ 즐겨찾기에 담았어요. 위쪽 퀵바에서 바로 열 수 있어요."));
  }

  function remove(key) {
    const before = items.length;
    items = items.filter((x) => x.k !== key);
    if (items.length === before) return;
    write(items);
    paintBar();
    paint();
    announce();
    toast(T("★ 즐겨찾기에서 뺐어요"));
  }

  function toggle(raw) {
    const key = String(raw && raw.k || "");
    if (!key) return;
    if (has(key)) remove(key);
    else add(raw);
  }

  function clear() {
    items = [];
    write(items);
    paintBar();
    paint();
    announce();
  }

  /* ---------------- 퀵바 ---------------- */

  let bar = null;
  let listBox = null;
  let editing = false;

  function ensureBar() {
    if (bar) return bar;
    bar = document.createElement("div");
    bar.id = "starBar";
    bar.className = "starbar";
    bar.hidden = true;
    bar.innerHTML =
      '<div class="starbar__inner">' +
        '<span class="starbar__lab" aria-hidden="true">' +
          '<svg viewBox="0 0 24 24"><path d="M12 3.2l2.6 5.6 6.2.8-4.6 4.3 1.2 6.1-5.4-3-5.4 3 1.2-6.1L3.2 9.6l6.2-.8z"/></svg>' +
          '<span id="starBarLab">내 즐겨찾기</span>' +
        "</span>" +
        '<div class="starbar__list" id="starList" role="list"></div>' +
        '<button class="starbar__edit" id="starEdit" type="button" aria-pressed="false">' +
          '<span id="starEditLab">편집</span>' +
        "</button>" +
      "</div>";
    const header = $("header.nav");
    if (header && header.parentNode) header.parentNode.insertBefore(bar, header.nextSibling);
    else document.body.insertBefore(bar, document.body.firstChild);

    listBox = $("#starList", bar);
    const editBtn = $("#starEdit", bar);
    if (editBtn) {
      editBtn.addEventListener("click", () => {
        editing = !editing;
        bar.classList.toggle("is-editing", editing);
        editBtn.setAttribute("aria-pressed", String(editing));
        const lab = $("#starEditLab");
        if (lab) lab.textContent = editing ? T("완료") : T("편집");
      });
    }
    return bar;
  }

  function chipHtml(item) {
    const name = displayName(item);
    const href = item.h || "#";
    const ext = /^https?:/i.test(href);
    const color = item.c ? ' style="--c:' + esc(item.c) + '"' : "";
    return (
      '<span role="listitem" class="starchip"><a class="starchip__link" href="' + esc(href) + '"' + (ext ? ' target="_blank" rel="noopener"' : "") + color + ">" +
        '<span class="starchip__ic" aria-hidden="true">★</span>' +
        '<span class="starchip__name">' + esc(name) + "</span>" +
      "</a>" +
      '<button type="button" class="starchip__x" data-star-remove="' + esc(item.k) +
        '" aria-label="' + esc(T("즐겨찾기에서 빼기") + " · " + name) + '">×</button></span>'
    );
  }

  function paintBar() {
    if (!items.length) {
      document.documentElement.classList.remove("has-stars");
      if (bar) bar.hidden = true;
      return;
    }
    ensureBar();
    bar.hidden = false;
    document.documentElement.classList.add("has-stars");
    if (listBox) listBox.innerHTML = items.map(chipHtml).join("");
    const lab = $("#starBarLab");
    if (lab) lab.textContent = T("내 즐겨찾기");
    const editLab = $("#starEditLab");
    if (editLab) editLab.textContent = editing ? T("완료") : T("편집");
  }

  /* ---------------- 별표 상태 반영 ---------------- */

  function paint() {
    $$("[data-star]").forEach((el) => {
      const key = el.getAttribute("data-star");
      if (!key) return;
      const on = has(key);
      el.classList.toggle("is-on", on);
      el.setAttribute("aria-pressed", String(on));
      const label = el.getAttribute("data-star-name") || "";
      el.title = on ? T("즐겨찾기에서 빼기") : T("즐겨찾기에 담기");
      if (el.tagName === "BUTTON") {
        el.setAttribute("aria-label", (on ? T("즐겨찾기에서 빼기") : T("즐겨찾기에 담기")) + (label ? " · " + label : ""));
      }
    });
  }

  function payloadOf(el) {
    return {
      k: el.getAttribute("data-star"),
      n: el.getAttribute("data-star-name") || el.getAttribute("data-star"),
      s: el.getAttribute("data-star-sub") || "",
      h: el.getAttribute("data-star-href") || "",
      c: el.getAttribute("data-star-color") || "",
      t: el.getAttribute("data-star-type") || ""
    };
  }

  /* ---------------- 클릭 가로채기 ----------------
     카드(<button>·<a>) 안에 있는 별표를 누르면 카드가 열리지 않게,
     캡처 단계에서 먼저 받아 처리한다. */
  document.addEventListener("click", (e) => {
    const rm = e.target.closest && e.target.closest("[data-star-remove]");
    if (rm) {
      e.preventDefault();
      e.stopPropagation();
      const index = $$("[data-star-remove]").indexOf(rm);
      remove(rm.getAttribute("data-star-remove"));
      const buttons = $$("[data-star-remove]");
      const next = buttons[Math.min(index, buttons.length - 1)] || $("#favBtn");
      if (next) next.focus();
      return;
    }
    const star = e.target.closest && e.target.closest("[data-star]");
    if (star) {
      e.preventDefault();
      e.stopPropagation();
      toggle(payloadOf(star));
    }
  }, true);

  /* ---------------- 바깥에서 쓰는 API ---------------- */

  window.STELNOTE = window.STELNOTE || {};
  window.STELNOTE.stars = {
    list: () => items.slice(),
    has: has,
    add: add,
    remove: remove,
    toggle: toggle,
    clear: clear,
    paint: paint,
    count: () => items.length
  };

  document.addEventListener("stelnote:lang", () => {
    paintBar();
    paint();
  });

  function start() {
    paintBar();
    paint();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
