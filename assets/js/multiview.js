/* =========================================================
   STELNOTE (스텔 노트) — multiview.js
   합방 동시 시청 링크 빌더 (multiview.html)
   · 멤버 2~4명 선택 → PC 창 나눠 열기 / Mul.Live 링크 / 공유 링크
   · 모바일에서는 차례대로 열 수 있는 전환 목록
   ========================================================= */
(function () {
  "use strict";

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const pickBox = $("#mvPick");
  if (!pickBox) return;

  const MAX = 4;
  const MIN = 2;
  const KEY = "stellive-portal-multiview";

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

  const DATA = window.PORTAL_DATA || {};
  const GEN_ORDER = { "1기": 1, "2기": 2, "3기": 3, "4기": 4 };
  const members = (Array.isArray(DATA.members) ? DATA.members.slice() : [])
    .filter((m) => m && m.id && m.chzzk)
    .sort((a, b) => (GEN_ORDER[a.gen] || 9) - (GEN_ORDER[b.gen] || 9)
      || String(a.debut).localeCompare(String(b.debut)));

  const nameOf = (m) => (langOf() === "ko" ? m.name : m.nameEn || m.name);
  const shortName = (m) => (langOf() === "ko" ? m.name : String(m.nameEn || m.name).split(" ").pop());
  const channelId = (m) => String(m.chzzk || "").split("/").filter(Boolean).pop() || "";
  const liveUrl = (m) => "https://chzzk.naver.com/live/" + channelId(m);

  let picked = [];
  let live = {};

  /* ---------------- 저장 · 주소 ---------------- */

  function readSaved() {
    let fromUrl = [];
    try {
      const q = new URLSearchParams(location.search).get("m") || "";
      fromUrl = q.split(",").map((x) => x.trim()).filter(Boolean);
    } catch (e) {}
    let saved = [];
    if (!fromUrl.length) {
      try { saved = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { saved = []; }
    }
    const valid = (id) => members.some((m) => m.id === id);
    const list = (fromUrl.length ? fromUrl : (Array.isArray(saved) ? saved : [])).filter(valid);
    return list.filter((id, i) => list.indexOf(id) === i).slice(0, MAX);
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(picked)); } catch (e) {}
    try {
      const url = new URL(location.href);
      if (picked.length) url.searchParams.set("m", picked.join(","));
      else url.searchParams.delete("m");
      history.replaceState(null, "", url.pathname + (url.search ? url.search : "") + url.hash);
    } catch (e) {}
  }

  function shareUrl() {
    const base = location.origin + location.pathname;
    return picked.length ? base + "?m=" + picked.map(encodeURIComponent).join(",") : base;
  }

  /* ---------------- 그리기 ---------------- */

  function liveOf(id) {
    return (live && live[id]) || null;
  }

  function paintPicker() {
    pickBox.innerHTML = members.map((m) => {
      const on = picked.indexOf(m.id) !== -1;
      const lv = liveOf(m.id);
      return (
        '<button class="mvchip' + (on ? " is-on" : "") + (lv ? " is-live" : "") + '" type="button"' +
          ' data-id="' + esc(m.id) + '" aria-pressed="' + (on ? "true" : "false") + '"' +
          ' style="--c:' + esc(m.color || "#ad97f3") + '">' +
          '<span class="mvchip__dot" aria-hidden="true"></span>' +
          '<span class="mvchip__name">' + esc(shortName(m)) + "</span>" +
          (lv ? '<span class="mvchip__live" aria-label="' + esc(T("방송 중")) + '"></span>' : "") +
          (on ? '<span class="mvchip__num" aria-hidden="true">' + (picked.indexOf(m.id) + 1) + "</span>" : "") +
        "</button>"
      );
    }).join("");
  }

  function paintList() {
    const list = $("#mvList");
    const empty = $("#mvEmpty");
    const acts = $("#mvActs");
    const count = $("#mvCount");
    const clearBtn = $("#mvClear");
    if (count) count.textContent = String(picked.length);
    if (clearBtn) clearBtn.hidden = picked.length === 0;
    if (empty) empty.hidden = picked.length > 0;
    if (acts) acts.hidden = picked.length < MIN;

    list.innerHTML = picked.map((id, i) => {
      const m = members.find((x) => x.id === id);
      if (!m) return "";
      const lv = liveOf(id);
      const state = lv
        ? '<span class="mvrow__state is-live">' + esc(T("방송 중")) + "</span>"
        : '<span class="mvrow__state">' + esc(T("꺼짐")) + "</span>";
      return (
        '<li class="mvrow" style="--c:' + esc(m.color || "#ad97f3") + '">' +
          '<span class="mvrow__num" aria-hidden="true">' + (i + 1) + "</span>" +
          '<span class="mvrow__body">' +
            '<span class="mvrow__name">' + esc(nameOf(m)) + "</span>" +
            '<span class="mvrow__sub">' + esc(T(m.gen) + " · " + T(m.unit)) + state + "</span>" +
          "</span>" +
          '<a class="mvrow__go" href="' + esc(liveUrl(m)) + '" target="_blank" rel="noopener">' + esc(T("열기")) + " ↗</a>" +
          '<span class="mvrow__x" role="presentation" data-mv-remove="' + esc(m.id) + '" aria-hidden="true">×</span>' +
        "</li>"
      );
    }).join("");

    const mul = $("#mvMul");
    if (mul) {
      mul.href = picked.length
        ? "https://mul.live/" + picked.map((id) => channelId(members.find((m) => m.id === id) || {})).filter(Boolean).join("/")
        : "https://mul.live/";
    }
  }

  function paint() {
    paintPicker();
    paintList();
  }

  /* ---------------- 선택 ---------------- */

  function toggle(id) {
    const at = picked.indexOf(id);
    if (at !== -1) picked.splice(at, 1);
    else {
      if (picked.length >= MAX) {
        note(T("한 번에 " + MAX + "명까지 고를 수 있어요. 하나를 빼고 다시 골라 주세요."));
        return;
      }
      picked.push(id);
    }
    save();
    paint();
  }

  function remove(id) {
    picked = picked.filter((x) => x !== id);
    save();
    paint();
  }

  let noteTimer = null;
  function note(text) {
    const box = $("#mvNote");
    if (!box) return;
    if (!box.dataset.orig) box.dataset.orig = box.innerHTML;
    const tip = document.createElement("span");
    tip.className = "mvnote__tip";
    tip.textContent = text;
    const old = $(".mvnote__tip", box);
    if (old) old.remove();
    box.appendChild(tip);
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => {
      const el = $(".mvnote__tip", box);
      if (el) el.remove();
    }, 3600);
  }

  pickBox.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-id]");
    if (!btn) return;
    toggle(btn.getAttribute("data-id"));
  });

  $("#mvList").addEventListener("click", (e) => {
    const x = e.target.closest("[data-mv-remove]");
    if (!x) return;
    e.preventDefault();
    remove(x.getAttribute("data-mv-remove"));
  });

  const clearBtn = $("#mvClear");
  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      picked = [];
      save();
      paint();
    });
  }

  /* ---------------- PC 창 나눠 열기 ---------------- */

  function layoutFor(n) {
    const w = Math.max(520, Math.min(880, Math.round(window.screen.availWidth / 2) - 8));
    const h = Math.max(340, Math.min(620, Math.round(window.screen.availHeight / 2) - 40));
    const left0 = Math.max(0, Math.round((window.screen.availWidth - w * 2) / 2));
    const top0 = Math.max(0, Math.round((window.screen.availHeight - h * Math.ceil(n / 2)) / 2));
    return { w: w, h: h, left0: left0, top0: top0 };
  }

  const openBtn = $("#mvOpen");
  if (openBtn) {
    openBtn.addEventListener("click", () => {
      if (picked.length < MIN) return;
      const { w, h, left0, top0 } = layoutFor(picked.length);
      let opened = 0;
      picked.forEach((id, i) => {
        const m = members.find((x) => x.id === id);
        if (!m) return;
        const left = left0 + (i % 2) * w;
        const top = top0 + Math.floor(i / 2) * h;
        const win = window.open(
          liveUrl(m),
          "stelnote_mv_" + i,
          "width=" + w + ",height=" + h + ",left=" + left + ",top=" + top + ",menubar=no,toolbar=no,location=yes,status=no"
        );
        if (win) opened++;
      });
      if (!opened) note(T("브라우저가 새 창을 막았어요. 주소창 오른쪽의 팝업 차단을 허용한 뒤 다시 눌러 주세요."));
      else note(T(opened + "개 창을 열었어요. 창을 화면에 맞춰 놓으면 한 화면에서 같이 볼 수 있어요."));
    });
  }

  /* ---------------- 공유 링크 복사 ---------------- */

  const copyBtn = $("#mvCopy");
  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      const url = shareUrl();
      try {
        await navigator.clipboard.writeText(url);
        note(T("공유 링크를 복사했어요. 친구에게 붙여 넣어 주세요."));
      } catch (e) {
        const ta = document.createElement("textarea");
        ta.value = url;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand("copy");
          note(T("공유 링크를 복사했어요. 친구에게 붙여 넣어 주세요."));
        } catch (err) {
          note(T("복사가 안 돼요. 주소창의 주소를 직접 복사해 주세요."));
        }
        ta.remove();
      }
    });
  }

  /* ---------------- 생방송 상태 ---------------- */

  function takeLive(data) {
    const map = {};
    ((data && data.live) || []).forEach((row) => {
      if (row && row.id) map[row.id] = row;
    });
    live = map;
    paint();
  }

  document.addEventListener("stelnote:live", (e) => takeLive(e.detail));
  if (window.STELNOTE && typeof window.STELNOTE.loadLive === "function") {
    Promise.resolve(window.STELNOTE.loadLive()).then(takeLive).catch(() => {});
  }

  document.addEventListener("stelnote:lang", paint);

  picked = readSaved();
  paint();
})();
