/* =========================================================
   STELNOTE (스텔 노트) — search.js
   통합 검색: 멤버 · 곡 · 연혁 · 업데이트 · 페이지
   Ctrl+K (⌘K) 또는 헤더 돋보기로 연다. 모든 페이지에서 같은 검색을 쓴다.
   ========================================================= */
(function () {
  "use strict";

  const DATA = window.PORTAL_DATA || {};
  const $ = (sel, root) => (root || document).querySelector(sel);

  const T = (text) => {
    const i18n = window.STELNOTE && window.STELNOTE.i18n;
    return i18n && typeof i18n.t === "function" ? i18n.t(text) : text;
  };
  const esc = (v) =>
    String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const KIND_LABEL = { member: "멤버", term: "용어", song: "곡", timeline: "연혁", update: "업데이트", page: "페이지" };
  const KIND_ORDER = ["member", "term", "song", "timeline", "update", "page"];

  let modal = null;
  let input = null;
  let listBox = null;
  let emptyBox = null;
  let results = [];
  let cursor = 0;
  let lastFocus = null;
  let updatesLoaded = false;
  let updatesLoading = false;

  /* ---------------- 검색 대상 ---------------- */

  function buildIndex() {
    const items = [];

    const members = (Array.isArray(DATA.members) ? DATA.members.slice() : []).concat(DATA.founder ? [DATA.founder] : []);
    members.forEach((m) => {
      if (!m || !m.id) return;
      items.push({
        kind: "member",
        title: m.name,
        sub: [m.gen, m.unit, m.nameEn].filter(Boolean).join(" · "),
        hay: [m.name, m.nameEn, m.fan, m.unit, m.tagline, m.gen].filter(Boolean).join(" ").toLowerCase(),
        color: m.color,
        id: m.id
      });
    });

    (Array.isArray(DATA.songs) ? DATA.songs : []).forEach((s) => {      if (!s || !s.id) return;
      items.push({
        kind: "song",
        title: s.title,
        sub: [s.artist, s.themes && s.themes[0] === "original" ? "오리지널" : ""].filter(Boolean).join(" · "),
        hay: [s.title, s.artist, s.orig].filter(Boolean).join(" ").toLowerCase(),
        href: "https://www.youtube.com/watch?v=" + s.id
      });
    });

    (Array.isArray(DATA.timeline) ? DATA.timeline : []).forEach((t) => {
      if (!t || !t.date) return;
      items.push({
        kind: "timeline",
        title: t.title,
        sub: t.date.replace(/-/g, "."),
        hay: [t.title, t.desc, t.date].filter(Boolean).join(" ").toLowerCase(),
        date: t.date
      });
    });

    // 용어 · 밈 사전 (terms.html) — 말을 그대로 찾을 수 있게
    const gloss = (window.STELNOTE_TERMS && Array.isArray(window.STELNOTE_TERMS.items)) ? window.STELNOTE_TERMS.items : [];
    gloss.forEach((g) => {
      if (!g || !g.id) return;
      const d = g.d || {};
      items.push({
        kind: "term",
        title: g.ko,
        sub: [g.en, "용어"].filter(Boolean).join(" · "),
        hay: [g.ko, g.en, g.ja, d.ko, d.en, d.ja].filter(Boolean).join(" ").toLowerCase(),
        href: "terms.html#t-" + g.id
      });
    });

    const HERE = location.pathname.indexOf("live.html") >= 0 ? "live.html" : null;
    [
      ["D-DAY", "index.html#dday"],
      ["올인원 링크 허브", "index.html#links"],
      ["멤버 도감", "index.html#members"],
      ["스텔라이브 연혁", "index.html#timeline"],
      ["오늘의 추천곡", "index.html#song"],
      ["지금 생방송", "live.html#onair"],
      ["최근 7일 방송 기록", "live.html#week7"],
      ["확정 방송 일정", "live.html#schedule"],
      ["방송 알림", "live.html#notify"],
      ["용어 · 밈 사전", "terms.html"],
      ["합방 같이 보기", "multiview.html"],
      ["내 스텔라이브 기록", "records.html"],
      ["업데이트 기록", "updates.html"]
    ].forEach(([title, href]) => {
      if (HERE && href === HERE) return;
      items.push({ kind: "page", title: title, sub: href.replace("#", " · "), hay: (title + " " + href).toLowerCase(), href: href });
    });

    return items;
  }

  const INDEX = buildIndex();

  function loadUpdates() {
    if (updatesLoaded || updatesLoading) return;
    updatesLoading = true;
    fetch("updates.html", { cache: "no-store" })
      .then((res) => (res.ok ? res.text() : ""))
      .then((html) => {
        if (!html) return;
        const doc = new DOMParser().parseFromString(html, "text/html");
        const rels = Array.from(doc.querySelectorAll(".rel"));
        rels.forEach((rel) => {
          const version = (($(".rel__version", rel) || {}).textContent || "").trim();
          const title = (($(".rel__title", rel) || {}).textContent || "").trim();
          if (!version && !title) return;
          const when = (($(".rel__when", rel) || {}).textContent || "").trim();
          const body = Array.from(rel.querySelectorAll(".upd p")).map((p) => p.textContent.trim()).join(" ");
          INDEX.push({
            kind: "update",
            title: (version ? version + " — " : "") + title,
            sub: when,
            hay: (version + " " + title + " " + body).toLowerCase(),
            href: "updates.html?ver=" + encodeURIComponent(version.replace(/^v/i, "")) + "#log"
          });
        });
        updatesLoaded = true;
      })
      .catch(() => {})
      .then(() => { updatesLoading = false; });
  }

  /* ---------------- 검색 ---------------- */

  function search(query) {
    const q = String(query || "").trim().toLowerCase();
    if (!q) return defaultResults();
    const words = q.split(/\s+/).filter(Boolean);
    const hits = [];
    INDEX.forEach((item) => {
      if (!words.every((w) => item.hay.indexOf(w) !== -1)) return;
      let score = 1;
      const title = item.title.toLowerCase();
      if (title === q) score = 100;
      else if (title.indexOf(q) === 0) score = 60;
      else if (title.indexOf(q) !== -1) score = 40;
      else score = 10;
      hits.push({ item: item, score: score });
    });
    hits.sort((a, b) => b.score - a.score || a.item.title.length - b.item.title.length);
    return hits.slice(0, 24).map((h) => h.item);
  }

  // 검색어가 없을 때는 가까운 생일과 최근 업데이트를 보여 준다.
  function defaultResults() {
    const out = INDEX.filter((i) => i.kind === "member").slice(0, 6);
    INDEX.filter((i) => i.kind === "update").slice(0, 3).forEach((i) => out.push(i));
    return out;
  }

  /* ---------------- 그리기 ---------------- */

  function build() {
    const wrap = document.createElement("div");
    wrap.id = "searchModal";
    wrap.className = "search";
    wrap.hidden = true;
    wrap.innerHTML =
      '<div class="search__backdrop" data-search-close></div>' +
      '<div class="search__card" role="dialog" aria-modal="true" aria-label="' + esc(T("통합 검색")) + '">' +
        '<div class="search__bar">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>' +
          '<input id="searchInput" type="search" autocomplete="off" spellcheck="false" ' +
            'placeholder="' + esc(T("검색어를 입력하세요")) + '" aria-controls="searchList" aria-label="' + esc(T("통합 검색")) + '">' +
          '<button class="search__close" type="button" data-search-close aria-label="' + esc(T("닫기")) + '">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>' +
          "</button>" +
        "</div>" +
        '<p class="search__hint" id="searchHint">' + esc(T("멤버·용어·곡·연혁·업데이트를 한 번에 찾아요. Ctrl+K (⌘K)")) + "</p>" +
        '<div class="search__list" id="searchList" role="listbox" aria-label="' + esc(T("통합 검색")) + '"></div>' +
        '<p class="search__empty" id="searchEmpty" hidden>' + esc(T("찾는 게 없어요. 다른 말로 한 번 더 찾아보세요.")) + "</p>" +
        '<div class="search__foot"><span>↑ ↓</span><span>' + esc(T("이동")) + '</span><span>↵ Enter</span><span>esc ' + esc(T("닫기")) + "</span></div>" +
      "</div>";
    document.body.appendChild(wrap);

    modal = wrap;
    input = $("#searchInput", wrap);
    listBox = $("#searchList", wrap);
    emptyBox = $("#searchEmpty", wrap);

    wrap.addEventListener("click", (e) => {
      if (e.target.closest("[data-search-close]")) close();
    });
    input.addEventListener("input", () => {
      loadUpdates();
      paint(input.value);
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
      else if (e.key === "Enter") { e.preventDefault(); activate(cursor); }
      else if (e.key === "Escape") { e.preventDefault(); close(); }
    });
    listBox.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-idx]");
      if (!btn) return;
      activate(Number(btn.getAttribute("data-idx")));
    });
    loadUpdates();
  }

  function paint(query) {
    results = search(query);
    listBox.innerHTML = "";

    if (!results.length) {
      emptyBox.hidden = false;
      listBox.hidden = true;
      return;
    }
    emptyBox.hidden = true;
    listBox.hidden = false;

    let html = "";
    let index = 0;
    KIND_ORDER.forEach((kind) => {
      const rows = results.filter((r) => r.kind === kind);
      if (!rows.length) return;
      html += '<p class="search__group">' + esc(T(KIND_LABEL[kind])) + "</p>";
      rows.forEach((row) => {
        const i = index++;
        const color = row.color ? ' style="--c:' + esc(row.color) + '"' : "";
        html +=
          '<button class="search__item" type="button" role="option" data-idx="' + i + '" id="searchOpt-' + i + '" aria-selected="false"' + color + ">" +
            '<span class="search__ico" aria-hidden="true">' + iconOf(row.kind) + "</span>" +
            '<span class="search__body"><span class="search__title">' + esc(row.title) + "</span>" +
              (row.sub ? '<span class="search__sub">' + esc(row.sub) + "</span>" : "") + "</span>" +
            '<span class="search__go" aria-hidden="true">' + (row.kind === "song" ? "YouTube ↗" : "↗") + "</span>" +
          "</button>";
      });
    });
    listBox.innerHTML = html;
    cursor = 0;
    highlight();
  }

  function iconOf(kind) {
    if (kind === "member") return "★";
    if (kind === "term") return "📖";
    if (kind === "song") return "♪";
    if (kind === "timeline") return "⌛";
    if (kind === "update") return "✎";
    return "→";
  }

  function move(delta) {
    if (!results.length) return;
    cursor = (cursor + delta + results.length) % results.length;
    highlight();
  }

  function highlight() {
    Array.from(listBox.querySelectorAll(".search__item")).forEach((el) => {
      const on = Number(el.getAttribute("data-idx")) === cursor;
      el.classList.toggle("is-on", on);
      el.setAttribute("aria-selected", String(on));
    });
    const active = $("#searchOpt-" + cursor, listBox);
    if (active) active.scrollIntoView({ block: "nearest" });
    input.setAttribute("aria-activedescendant", "searchOpt-" + cursor);
  }

  function activate(index) {
    const row = results[index];
    if (!row) return;
    close();

    if (row.kind === "member") {
      if (typeof window.STELNOTE.openMember === "function" && $("#memberGrid")) {
        window.STELNOTE.openMember(row.id);
        return;
      }
      location.href = "index.html?member=" + encodeURIComponent(row.id) + "#members";
      return;
    }
    if (row.kind === "timeline") {
      if ($("#timelineList")) {
        flashTimeline(row.date);
        return;
      }
      location.href = "index.html?tl=" + encodeURIComponent(row.date) + "#timeline";
      return;
    }
    if (row.kind === "term") {
      // 이미 사전 페이지라면 그 자리에서 그 말로 이동한다.
      if (window.STELNOTE.glossary && $("#glosGrid")) {
        const id = String(row.href || "").split("#")[1] || "";
        const el = document.getElementById(id);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          el.classList.add("is-flash");
          setTimeout(() => el.classList.remove("is-flash"), 2000);
          return;
        }
      }
      location.href = row.href;
      return;
    }
    if (row.href) {
      if (row.kind === "song") window.open(row.href, "_blank", "noopener");
      else location.href = row.href;
    }
  }

  // 같은 페이지에서 연혁을 고르면 그 카드로 이동해 잠깐 강조한다.
  function flashTimeline(date) {
    const list = $("#timelineList");
    if (!list) return;
    const card = Array.from(list.querySelectorAll(".tl")).find((li) => {
      const el = $(".tl__date", li);
      return el && el.textContent.replace(/\./g, "-") === date;
    });
    if (!card) return;
    card.scrollIntoView({ behavior: "smooth", block: "center" });
    card.classList.add("is-flash");
    setTimeout(() => card.classList.remove("is-flash"), 2200);
  }

  /* ---------------- 열기 / 닫기 ---------------- */

  function open(prefill) {
    if (!modal) build();
    lastFocus = document.activeElement;
    modal.hidden = false;
    document.body.classList.add("search-open");
    input.value = prefill || "";
    paint(input.value);
    input.focus();
    if (prefill) input.select();
  }

  function close() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove("search-open");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function toggle() {
    if (!modal || modal.hidden) open("");
    else close();
  }

  /* ---------------- 헤더 버튼 · 단축키 ---------------- */

  function mountButton() {
    const actions = $(".nav__actions");
    if (!actions) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "searchBtn";
    btn.className = "icon-btn search-btn";
    btn.title = T("통합 검색") + " (Ctrl+K)";
    btn.setAttribute("aria-label", T("통합 검색"));
    btn.setAttribute("aria-haspopup", "dialog");
    btn.setAttribute("aria-expanded", "false");
    btn.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true">' +
        '<circle cx="11" cy="11" r="6.6"/><path d="M15.9 15.9l4.3 4.3"/>' +
      "</svg>";
    btn.addEventListener("click", () => {
      open("");
      btn.setAttribute("aria-expanded", "true");
    });
    actions.insertBefore(btn, actions.firstChild);
  }

  document.addEventListener("keydown", (e) => {
    const key = String(e.key || "").toLowerCase();
    if ((e.ctrlKey || e.metaKey) && key === "k") {
      e.preventDefault();
      toggle();
    }
  });

  window.STELNOTE = window.STELNOTE || {};
  window.STELNOTE.openSearch = open;

  // 언어를 바꾸면 버튼 설명과 모달 문구도 그 언어로 맞춘다.
  document.addEventListener("stelnote:lang", () => {
    const btn = document.getElementById("searchBtn");
    if (btn) {
      btn.title = T("통합 검색") + " (Ctrl+K)";
      btn.setAttribute("aria-label", T("통합 검색"));
    }
    if (modal && !modal.hidden) paint(input.value);
  });

  mountButton();
})();
