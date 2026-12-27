/* =========================================================
   STELNOTE (스텔 노트) — updates.js
   업데이트 기록: 맨 위 핵심 요약, 버전·키워드 검색과 종류(신규/개선/수정/문구) 거르기
   카드의 글자를 그대로 읽어 그리거나 거르므로, 새 버전을 올리면 따로 손볼 곳이 없다.
   ========================================================= */
(function () {
  "use strict";

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const list = $(".releases");
  if (!list) return;

  const cards = $$("li.rel", list);
  const input = $("#relSearch");
  const clearBtn = $("#relClear");
  const countBox = $("#relCount");
  const emptyBox = $("#relEmpty");
  const kindBox = $("#relKinds");

  const squash = (text) => String(text || "").replace(/\s+/g, " ").trim().toLowerCase();
  const KINDS = { all: "전체", new: "새 기능", improve: "개선", fix: "수정", copy: "문구" };

  // 카드마다 비교용 글자와 들어 있는 항목 종류를 미리 뽑아 둔다.
  cards.forEach((card) => {
    const kinds = $$(".upd__kind", card).map((el) => el.getAttribute("data-kind")).filter(Boolean);
    card.dataset.kinds = " " + kinds.join(" ") + " ";
    const version = (($(".rel__version", card) || {}).textContent || "").trim().toLowerCase();
    card.dataset.text = squash(card.textContent);
    card.dataset.version = version;
  });

  /* ---------------- 맨 위 핵심 요약 ----------------
     맨 위 버전 카드의 앞 세 항목을 읽어 요약 카드에 그린다.
     항목이 모자라면 아래 카드에서 채우고, 어느 버전에서 왔는지 함께 적는다. */
  const sumBox = $("#upSum");
  const sumList = $("#upSumList");
  const sumVer = $("#upSumVer");
  const sumWhen = $("#upSumWhen");
  const SUM_MAX = 3;
  const DESC_MAX = 110;

  const textOf = (el) => (el ? String(el.textContent || "").replace(/\s+/g, " ").trim() : "");

  // 긴 안내문은 문장이 끝나는 자리나 낱말 경계에서 줄이고 말줄임표를 붙인다.
  function clip(text, max) {
    const s = String(text || "").trim();
    if (s.length <= max) return s;
    const window = s.slice(0, max + 24);
    let stop = -1;
    for (let i = 0; i < window.length; i++) {
      const ch = window[i];
      if (ch === "." || ch === "!" || ch === "?" || ch === "…") stop = i + 1;
    }
    if (stop >= max * 0.55) return window.slice(0, stop).trim();
    const space = window.lastIndexOf(" ", max);
    const head = space > max * 0.55 ? window.slice(0, space) : window.slice(0, max);
    return head.replace(/[\s.,;:·—\-]+$/, "") + "…";
  }

  // 항목 하나에서 종류·제목·설명을 뽑는다. 제목은 문장 맨 앞의 굵은 글씨다.
  function readItem(li) {
    const p = $("p", li);
    if (!p) return null;
    const kindEl = $(".upd__kind", li);
    const body = p.cloneNode(true);
    const first = body.querySelector("strong");
    let title = "";
    if (first && first === body.firstElementChild) {
      title = textOf(first);
      body.removeChild(first);
      // 굵은 제목 뒤에 붙은 '—' 같은 구분 기호를 뗀다.
      while (body.firstChild) {
        const node = body.firstChild;
        if (node.nodeType === 1) break;
        const rest = String(node.nodeValue || "").replace(/^[\s—–\-·:]+/, "");
        if (rest.trim()) { node.nodeValue = rest; break; }
        body.removeChild(node);
      }
    }
    return {
      kind: kindEl ? kindEl.getAttribute("data-kind") || "" : "",
      kindLabel: textOf(kindEl),
      title: title,
      desc: clip(textOf(body), DESC_MAX)
    };
  }

  function renderSummary() {
    if (!sumBox || !sumList) return;
    const top = cards[0];
    if (!top) return;
    const version = textOf($(".rel__version", top));
    const rows = [];
    cards.forEach((card) => {
      if (rows.length >= SUM_MAX) return;
      const cardVer = textOf($(".rel__version", card));
      $$(".upd", card).forEach((li) => {
        if (rows.length >= SUM_MAX) return;
        const item = readItem(li);
        if (!item || (!item.title && !item.desc)) return;
        item.ver = cardVer;
        rows.push(item);
      });
    });
    if (!rows.length) return;

    const frag = document.createDocumentFragment();
    rows.forEach((row, i) => {
      const li = document.createElement("li");
      li.className = "upsum__item";

      const num = document.createElement("span");
      num.className = "upsum__num";
      num.setAttribute("aria-hidden", "true");
      num.textContent = String(i + 1).padStart(2, "0");

      const body = document.createElement("div");
      body.className = "upsum__body";

      const line = document.createElement("p");
      line.className = "upsum__line";
      if (row.kind && row.kindLabel) {
        const chip = document.createElement("span");
        chip.className = "upd__kind upsum__kind";
        chip.setAttribute("data-kind", row.kind);
        chip.textContent = row.kindLabel;
        line.appendChild(chip);
      }
      if (row.title) {
        const title = document.createElement("strong");
        title.className = "upsum__title";
        title.textContent = row.title;
        line.appendChild(title);
      }
      if (row.ver && row.ver !== version) {
        const from = document.createElement("span");
        from.className = "upsum__from mono";
        from.textContent = row.ver;
        line.appendChild(from);
      }
      body.appendChild(line);

      if (row.desc) {
        const desc = document.createElement("p");
        desc.className = "upsum__desc";
        desc.textContent = row.desc;
        body.appendChild(desc);
      }

      li.appendChild(num);
      li.appendChild(body);
      frag.appendChild(li);
    });
    sumList.textContent = "";
    sumList.appendChild(frag);
    if (sumVer) sumVer.textContent = version;
    if (sumWhen) sumWhen.textContent = textOf($(".rel__when", top));
    sumBox.hidden = false;
  }

  let kind = "all";

  function queryWords() {
    const raw = squash(input ? input.value : "").replace(/^v(?=\d)/, "");
    return raw ? raw.split(" ").filter(Boolean) : [];
  }

  function matches(card, words) {
    if (kind !== "all" && (card.dataset.kinds || "").indexOf(" " + kind + " ") === -1) return false;
    if (!words.length) return true;
    const text = (card.dataset.text || "") + " " + squash(card.textContent);
    const version = card.dataset.version || "";
    return words.every((w) => text.indexOf(w) !== -1 || version.indexOf(w) !== -1);
  }

  function apply() {
    const words = queryWords();
    let shown = 0;
    cards.forEach((card) => {
      const ok = matches(card, words);
      card.hidden = !ok;
      if (ok) shown += 1;
    });
    if (emptyBox) emptyBox.hidden = shown > 0;
    if (countBox) {
      const active = words.length > 0 || kind !== "all";
      const lang = window.STELNOTE?.i18n?.lang();
      countBox.textContent = lang === "en" ? (active ? "Matches: " : "Versions: ") + shown
        : lang === "ja" ? (active ? "検索結果 " : "全 ") + shown + "件"
        : (active ? "찾은 버전 " : "전체 ") + shown + "개" + (active ? "" : " 버전");
    }
    if (clearBtn) clearBtn.hidden = !(input && input.value);
  }

  if (input) {
    input.addEventListener("input", apply);
    input.addEventListener("search", apply);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && input.value) {
        e.stopPropagation();
        input.value = "";
        apply();
      }
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      if (!input) return;
      input.value = "";
      input.focus();
      apply();
    });
  }

  if (kindBox) {
    kindBox.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-kind]");
      if (!btn) return;
      kind = btn.getAttribute("data-kind") || "all";
      if (!KINDS[kind]) kind = "all";
      $$("[data-kind]", kindBox).forEach((b) => {
        const on = b === btn;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", String(on));
      });
      apply();
    });
  }

  function refreshLanguage() {
    const lang = window.STELNOTE?.i18n?.lang();
    if (input) {
      input.placeholder = lang === "ja" ? "バージョン番号やキーワードで検索"
        : lang === "en" ? "Search by version or keyword" : "버전 번호나 키워드로 찾기 — 예) 1.7, 캘린더, 검색";
      input.setAttribute("aria-label", lang === "ja" ? "更新履歴を検索"
        : lang === "en" ? "Search updates" : "업데이트 기록 검색");
    }
    renderSummary();
    apply();
  }
  document.addEventListener("stelnote:lang", refreshLanguage);
  refreshLanguage();
})();
