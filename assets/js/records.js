/* 스텔 노트 (StelNote) — records.js
   내 스텔라이브 기록: 치지직 로그인 계정으로 15명(활동 14명 + 강지)의
   팔로우 시작일·D+일수, 구독 개월·티어를 한 번에 불러와 보여 준다. */
(function () {
  "use strict";

  const $ = (sel) => document.querySelector(sel);
  const DATA = window.PORTAL_DATA || {};
  const API = "https://stelnote-auth.stelnote.workers.dev/api/follow-status/all";

  const el = {
    bar: $("#recBar"),
    nick: $("#recNick"),
    stamp: $("#recStamp"),
    refresh: $("#recRefresh"),
    summary: $("#recSummary"),
    followNum: $("#recFollowNum"),
    subNum: $("#recSubNum"),
    longNum: $("#recLongNum"),
    longName: $("#recLongName"),
    toolbar: $("#recToolbar"),
    filters: $("#recFilters"),
    count: $("#recCount"),
    sort: $("#recSort"),
    grid: $("#recGrid"),
    badges: $("#recBadges"),
    badgeGrid: $("#recBadgeGrid"),
    badgeCount: $("#recBadgeCount"),
    badgeNote: $("#recBadgeNote"),
    loading: $("#recLoading"),
    guest: $("#recGuest"),
    error: $("#recError"),
    retry: $("#recRetry"),
    login: $("#recLogin"),
  };

  const FOUNDER_FALLBACK = {
    id: "gangji",
    name: "강지",
    gen: "설립자",
    unit: "스텔라이브",
    color: "#8182b8",
    img: "assets/img/members/gangji.webp",
    emoji: "🥔",
    chzzk: "https://chzzk.naver.com/b5ed5db484d04faf4d150aedd362f34b",
  };

  function memberList() {
    const list = Array.isArray(DATA.members) ? DATA.members.slice() : [];
    list.push(DATA.founder || FOUNDER_FALLBACK);
    return list;
  }

  function escapeHtml(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  const num = (n) => Number(n || 0).toLocaleString("ko-KR");
  const fmtDate = (d) => String(d || "").replace(/-/g, ".");
  const T = (text) => {
    const i18n = window.STELNOTE && window.STELNOTE.i18n;
    return i18n && typeof i18n.t === "function" ? i18n.t(text) : text;
  };

  /* ---------------- 팔로우 기념일 ----------------
     팔로우한 날부터 오늘까지 일수(KST)로 100일 단위·1주년(365일)·2주년(730일)… 중
     가장 가까운 다가오는 기념일을 계산한다. 오늘이 기념일이면 축하 문구를 보여 준다. */
  const annivLabel = (n) => (n >= 365 && n % 365 === 0 ? n / 365 + "주년" : num(n) + "일");

  function followAnniv(following) {
    if (!following) return null;
    const raw = following.days;
    const days = typeof raw === "number" && isFinite(raw) ? Math.max(0, Math.floor(raw)) : null;
    if (days === null) return null;
    const base = Math.max(days, 1);
    const next = Math.min(Math.ceil(base / 100) * 100, Math.ceil(base / 365) * 365);
    const label = annivLabel(next);
    if (next === days) return { label: label, text: "🎉 오늘 팔로우 " + label + "!", today: true };
    return { label: label, text: "다음 기념일 · " + label + "까지 D-" + num(next - days), today: false };
  }

  function chzzkUser() {
    const api = window.STELNOTE;
    try { return api && typeof api.getUser === "function" ? api.getUser() : null; } catch (e) { return null; }
  }

  let rows = [];      // [{ member, result }]
  let loadedAt = "";

  // 세션에 붙은 인증 머리말(서버가 토큰의 주인으로만 조회한다)
  function authHeaders() {
    const api = window.STELNOTE;
    try { return api && typeof api.authHeaders === "function" ? api.authHeaders() : {}; } catch (e) { return {}; }
  }

  // 인증이 통하지 않으면(구버전 세션·만료) 세션을 정리하고 다시 로그인하도록 안내한다.
  function needRelogin() {
    const api = window.STELNOTE;
    show("guest");
    if (api && typeof api.relogin === "function") api.relogin("보안 업데이트로 다시 로그인해 주세요.");
  }

  function show(which) {
    if (el.bar) el.bar.hidden = which !== "ready";
    if (el.summary) el.summary.hidden = which !== "ready";
    if (el.toolbar) el.toolbar.hidden = which !== "ready";
    if (el.filters) el.filters.hidden = which !== "ready";
    if (el.grid) el.grid.hidden = which !== "ready";
    if (el.loading) el.loading.hidden = which !== "loading";
    if (el.guest) el.guest.hidden = which !== "guest";
    if (el.error) el.error.hidden = which !== "error";
    if (el.badges) el.badges.hidden = which !== "ready" && which !== "guest";
    if (which === "ready") renderBadges(false);
    else if (which === "guest") renderBadges(true);
  }

  /* ---------------- 뱃지 · 마일스톤 ----------------
     이미 불러온 팔로우 일수·구독 개월 수만으로 계산한다(추가 요청 없음).
     가장 오래 팔로우한 멤버·가장 오래 구독한 멤버를 기준으로 다음 목표까지 남은 양을 보여 준다. */
  const BADGES = [
    { id: "first", icon: "🌱", name: "첫 발걸음", kind: "follows", target: 1, hint: "첫 팔로우로 바로 해금!" },
    { id: "ten", icon: "🌟", name: "스텔 컬렉터", kind: "follows", target: 10, hint: "멤버 10명 팔로우 시 해금!" },
    { id: "d100", icon: "💯", name: "100일", kind: "days", target: 100, hint: "멤버 100일 팔로우 시 해금!" },
    { id: "d200", icon: "🎉", name: "200일", kind: "days", target: 200, hint: "멤버 200일 팔로우 시 해금!" },
    { id: "year", icon: "🎂", name: "1주년", kind: "days", target: 365, hint: "멤버 365일(1년) 팔로우 시 해금!" },
    { id: "sub1", icon: "💜", name: "첫 구독", kind: "months", target: 1, hint: "첫 구독으로 바로 해금!" },
    { id: "sub3", icon: "💎", name: "3개월 구독", kind: "months", target: 3, hint: "멤버 3개월 구독 시 해금!" },
    { id: "sub6", icon: "👑", name: "6개월 단골", kind: "months", target: 6, hint: "멤버 6개월 구독 시 해금!" }
  ];

  function badgeStats() {
    const followed = rows.filter((x) => x.result && x.result.following);
    const subs = rows.filter((x) => x.result && x.result.subscription);
    let bestDays = null;
    followed.forEach((x) => {
      const d = Number((x.result.following || {}).days || 0);
      if (!bestDays || d > bestDays.days) bestDays = { member: x.member, days: d };
    });
    let bestSub = null;
    subs.forEach((x) => {
      const m = Number((x.result.subscription || {}).months || 0);
      if (!bestSub || m > bestSub.months) bestSub = { member: x.member, months: m };
    });
    return { follows: followed.length, subs: subs.length, bestDays: bestDays, bestSub: bestSub };
  }

  function badgeValue(b, stats) {
    if (!stats) return { value: 0, who: "", color: "" };
    if (b.kind === "follows") return { value: stats.follows, who: "", color: "" };
    const best = b.kind === "days" ? stats.bestDays : stats.bestSub;
    if (!best) return { value: 0, who: "", color: "" };
    return {
      value: b.kind === "days" ? best.days : best.months,
      who: best.member.name,
      color: best.member.color || ""
    };
  }

  let guestMode = false;

  function renderBadges(guest) {
    if (!el.badges) return;
    guestMode = guest;
    const stats = guest ? null : badgeStats();
    const lang = window.STELNOTE?.i18n?.lang() || "ko";
    let got = 0;
    if (el.badgeGrid) {
      el.badgeGrid.innerHTML = BADGES.map((b) => {
        const v = badgeValue(b, stats);
        const on = v.value >= b.target;
        if (on) got += 1;
        const pct = Math.min(100, Math.round((v.value / b.target) * 100));
        let meta;
        if (on) {
          meta = b.kind === "follows" ? num(v.value) + "명 팔로우"
            : b.kind === "days" ? v.who + " · D+" + num(v.value)
            : v.who + " · " + num(v.value) + "개월";
        } else if (guest) {
          meta = b.kind === "follows" ? b.target + "명 팔로우"
            : b.kind === "days" ? b.target + "일 팔로우"
            : b.target + "개월 구독";
        } else {
          meta = b.kind === "follows" ? b.target - v.value + "명 더"
            : b.kind === "days" ? "D-" + num(b.target - v.value) + " 남았어요"
            : b.target - v.value + "개월 더";
        }
        if (lang !== "ko") {
          const n = on ? v.value : guest ? b.target : b.target - v.value;
          const unit = b.kind === "follows" ? (lang === "ja" ? "人フォロー" : n === 1 ? " follow" : " follows")
            : b.kind === "days" ? (lang === "ja" ? "日" : n === 1 ? " day" : " days")
            : (lang === "ja" ? "か月" : n === 1 ? " month" : " months");
          const prefix = on && v.who ? v.who + " · " : "";
          const left = !on && !guest;
          meta = prefix + (left && lang === "ja" ? "あと" : "") + n + unit + (left && lang === "en" ? " left" : "");
        }
        const tip = '<span class="badge__tip" role="tooltip">' + escapeHtml(T(b.hint)) + "</span>";
        const ask = on ? ""
          : '<button class="badge__q" type="button" aria-expanded="false" aria-label="' +
            escapeHtml(T(b.name)) + " " + escapeHtml(T("해금 조건 보기")) + '" title="' + escapeHtml(T("해금 조건 보기")) + '">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.1"/>' +
            '<path d="M12 10.9v6.1" stroke-linecap="round"/><circle cx="12" cy="7.6" r="1.15" fill="currentColor" stroke="none"/></svg>' +
            "</button>";
        const lock = on ? "" : '<span class="badge__lock" aria-hidden="true">🔒</span>';
        const corner = ask || lock ? '<span class="badge__corner">' + ask + lock + "</span>" : "";
        return '<article class="badge' + (on ? " badge--on" : "") + '" style="--c:' + escapeHtml(v.color || "var(--p2)") + '">' +
            '<span class="badge__ico" aria-hidden="true">' + b.icon + "</span>" +
            '<div class="badge__main">' +
              '<p class="badge__name">' + escapeHtml(T(b.name)) + "</p>" +
              '<p class="badge__meta">' + escapeHtml(meta) + "</p>" +
              '<span class="badge__bar" aria-hidden="true"><span style="width:' + pct + '%"></span></span>' +
            "</div>" +
            corner +
            tip +
          "</article>";
      }).join("");
    }
    if (el.badgeCount) el.badgeCount.textContent = guest ? T("미리보기")
      : (lang === "en" ? "Earned " : lang === "ja" ? "獲得 " : "획득 ") + got + " / " + BADGES.length;
    if (el.badgeNote) {
      el.badgeNote.textContent = guest
        ? "치지직으로 로그인하면 내 팔로우·구독 기록으로 뱃지가 하나씩 채워져요."
        : "달성한 뱃지는 멤버 상징색으로 빛나요. 기록이 바뀌면 다음 목표도 다시 계산돼요.";
    }
  }

  // 잠긴 뱃지의 해금 조건 풍선: 눌러서 열고, 다른 곳을 누르면 닫힌다.
  if (el.badgeGrid) {
    el.badgeGrid.addEventListener("click", (e) => {
      const ask = e.target.closest(".badge__q");
      if (ask) {
        const card = ask.closest(".badge");
        const open = !card.classList.contains("is-open");
        el.badgeGrid.querySelectorAll(".badge.is-open").forEach((x) => {
          x.classList.remove("is-open");
          const q = x.querySelector(".badge__q");
          if (q) q.setAttribute("aria-expanded", "false");
        });
        card.classList.toggle("is-open", open);
        ask.setAttribute("aria-expanded", String(open));
        return;
      }
      if (!e.target.closest(".badge__tip")) {
        el.badgeGrid.querySelectorAll(".badge.is-open").forEach((x) => {
          x.classList.remove("is-open");
          const q = x.querySelector(".badge__q");
          if (q) q.setAttribute("aria-expanded", "false");
        });
      }
    });
    document.addEventListener("click", (e) => {
      if (el.badgeGrid.contains(e.target)) return;
      el.badgeGrid.querySelectorAll(".badge.is-open").forEach((x) => {
        x.classList.remove("is-open");
        const q = x.querySelector(".badge__q");
        if (q) q.setAttribute("aria-expanded", "false");
      });
    });
  }

  function renderSummary() {
    const followed = rows.filter((x) => x.result && x.result.following);
    const subs = rows.filter((x) => x.result && x.result.subscription);
    const longest = followed.reduce((best, cur) => {
      const d = Number((cur.result.following || {}).days || -1);
      return !best || d > Number((best.result.following || {}).days || -1) ? cur : best;
    }, null);

    if (el.followNum) el.followNum.innerHTML = num(followed.length) + "<small>" + T("명") + "</small>";
    if (el.subNum) el.subNum.innerHTML = num(subs.length) + "<small>" + T("명") + "</small>";
    if (longest) {
      const f = longest.result.following;
      if (el.longNum) el.longNum.textContent = "D+" + num(f.days);
      if (el.longName) el.longName.textContent = longest.member.name;
    } else {
      if (el.longNum) el.longNum.textContent = "-";
      if (el.longName) el.longName.textContent = T("아직 팔로우한 멤버가 없어요");
    }
    paintCount();
    if (el.stamp && loadedAt) {
      const t = String(loadedAt).slice(0, 16).replace("T", " ");
      el.stamp.textContent = t.replace(/-/g, ".") + " 기준";
    }
  }

  function cardHtml(row) {
    const m = row.member;
    const r = row.result;
    const color = m.color || "#ad97f3";
    const avatar = m.img
      ? '<img src="' + escapeHtml(m.img) + '" alt="" loading="lazy" decoding="async">'
      : '<span aria-hidden="true">' + escapeHtml(m.emoji || "✦") + "</span>";

    let followCell;
    let subCell;
    let off = false;

    if (!r) {
      followCell = "지금은 불러오지 못했어요";
      subCell = "-";
      off = true;
    } else {
      const f = r.following;
      followCell = f
        ? escapeHtml(fmtDate(f.date)) + "부터 <b class=\"rec-card__dday\">D+" + num(f.days) + "</b>"
        : "아직 팔로우하지 않았어요";
      if (!f) off = true;
      const s = r.subscription;
      subCell = s
        ? "<b>" + num(s.months) + "개월</b>" + (s.tierName ? " · " + escapeHtml(s.tierName) : s.tier ? " · 티어 " + escapeHtml(s.tier) : "")
        : "구독 중이 아니에요";
    }

    const gen = [m.gen, m.unit && m.unit !== "스텔라이브" ? m.unit : ""].filter(Boolean).join(" · ");
    const url = m.chzzk || ("https://chzzk.naver.com/" + (m.id || ""));
    const anniv = r ? followAnniv(r.following) : null;

    return (
      '<article class="rec-card' + (off ? " is-off" : "") + '" style="--c:' + escapeHtml(color) + '">' +
        '<div class="rec-card__avatar">' + avatar + "</div>" +
        '<div class="rec-card__main">' +
          '<p class="rec-card__name">' + escapeHtml(m.name) +
            (gen ? '<span class="rec-card__gen">' + escapeHtml(gen) + "</span>" : "") +
          "</p>" +
          '<p class="rec-card__row"><span class="rec-card__label">팔로우</span>' +
            '<span class="rec-card__val">' + followCell + "</span></p>" +
          '<p class="rec-card__row"><span class="rec-card__label">구독</span>' +
            '<span class="rec-card__val">' + subCell + "</span></p>" +
          (anniv ? '<p class="rec-card__anniv"' + (anniv.today ? ' data-today="1"' : "") + ">" + escapeHtml(anniv.text) + "</p>" : "") +
        "</div>" +
        '<a class="rec-card__go" href="' + escapeHtml(url) + '" target="_blank" rel="noopener" ' +
          'aria-label="' + escapeHtml(m.name) + ' 치지직 채널">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>' +
        "</a>" +
      "</article>"
    );
  }

  function sortRows(mode) {
    const list = rows.slice();
    const order = new Map(memberList().map((m, i) => [m.id, i]));
    const daysOf = (x) => (x.result && x.result.following && typeof x.result.following.days === "number" ? x.result.following.days : null);
    const monthsOf = (x) => (x.result && x.result.subscription ? Number(x.result.subscription.months || 0) : 0);
    list.sort((a, b) => {
      const da = daysOf(a), db = daysOf(b);
      if (mode === "longest" || mode === "recent") {
        if (da === null && db === null) return order.get(a.member.id) - order.get(b.member.id);
        if (da === null) return 1;
        if (db === null) return -1;
        return mode === "longest" ? db - da : da - db;
      }
      if (mode === "sub") {
        const ma = monthsOf(a), mb = monthsOf(b);
        if (ma !== mb) return mb - ma;
        if ((da === null) !== (db === null)) return da === null ? 1 : -1;
        return order.get(a.member.id) - order.get(b.member.id);
      }
      return order.get(a.member.id) - order.get(b.member.id);
    });
    return list;
  }

  // 멤버 목록 필터: 전체 · 팔로우 중 · 구독 중
  let filterMode = "all";

  function filteredRows() {
    if (filterMode === "follow") return rows.filter((x) => x.result && x.result.following);
    if (filterMode === "sub") return rows.filter((x) => x.result && x.result.subscription);
    return rows;
  }

  function paintCount() {
    if (!el.count) return;
    const followed = rows.filter((x) => x.result && x.result.following);
    const subs = rows.filter((x) => x.result && x.result.subscription);
    const shown = filteredRows().length;
    if (filterMode === "follow") {
      el.count.innerHTML = T("팔로우 중") + " <b>" + num(followed.length) + "</b>" + T("명") +
        " <span class=\"rec-count__dim\">/ " + T("전체") + " " + rows.length + T("명") + "</span>";
    } else if (filterMode === "sub") {
      el.count.innerHTML = T("구독 중") + " <b>" + num(subs.length) + "</b>" + T("명") +
        " <span class=\"rec-count__dim\">/ " + T("전체") + " " + rows.length + T("명") + "</span>";
    } else {
      el.count.innerHTML =
        T("팔로우") + " <b>" + num(followed.length) + "</b>" + T("명") + " · " + T("구독") + " <b>" + num(subs.length) +
        "</b>" + T("명") + " <span class=\"rec-count__dim\">/ " + T("전체") + " " + rows.length + T("명") + "</span>";
    }
  }

  function renderGrid() {
    if (!el.grid) return;
    const mode = el.sort ? el.sort.value : "longest";
    const list = sortRows(mode).filter((x) => filteredRows().some((y) => y === x));
    el.grid.innerHTML = list.map(cardHtml).join("");
    paintCount();
    if (el.grid.childElementCount === 0) {
      el.grid.innerHTML = '<p class="rec-grid__none">' +
        escapeHtml(filterMode === "follow" ? T("아직 팔로우한 멤버가 없어요.")
          : filterMode === "sub" ? T("아직 구독 중인 멤버가 없어요.") : "") + "</p>";
    }
  }

  function paint(payload) {
    const byId = new Map();
    (payload && Array.isArray(payload.results) ? payload.results : []).forEach((r) => {
      if (r && r.memberId) byId.set(r.memberId, r.ok ? r : null);
    });
    rows = memberList().map((m) => {
      const r = byId.get(m.id);
      return { member: m, result: r || null };
    });
    loadedAt = (payload && payload.checkedAt) || "";

    const user = chzzkUser();
    if (el.nick) el.nick.textContent = (user && user.nickname) || (payload && payload.nickname) || "치지직 사용자";

    if (rows.every((x) => !x.result)) { show("error"); return; }
    renderSummary();
    renderGrid();
    show("ready");
  }

  let loading = false;
  function load(force) {
    const user = chzzkUser();
    if (!user || !user.channelId) { show("guest"); return; }
    if (loading) return;
    loading = true;
    show("loading");
    const url = API + (force ? "?fresh=1&_=" + Date.now() : "");
    fetch(url, { cache: "no-store", headers: authHeaders() })
      .then((res) => res.json().then((body) => ({ ok: res.ok, status: res.status, body })).catch(() => ({ ok: false, status: res.status, body: null })))
      .then((r) => {
        if (r.status === 401) { needRelogin(); return; }
        if (!r.ok || !r.body || !r.body.ok || !Array.isArray(r.body.results)) { show("error"); return; }
        paint(r.body);
      })
      .catch(() => show("error"))
      .then(() => { loading = false; });
  }

  if (el.sort) el.sort.addEventListener("change", renderGrid);
  if (el.filters) {
    el.filters.addEventListener("click", (e) => {
      const chip = e.target.closest(".chip");
      if (!chip || !el.filters.contains(chip)) return;
      filterMode = chip.dataset.filter || "all";
      Array.prototype.forEach.call(el.filters.querySelectorAll(".chip"), (c) => {
        const on = c === chip;
        c.classList.toggle("is-active", on);
        c.setAttribute("aria-selected", String(on));
      });
      renderGrid();
    });
  }
  if (el.refresh) el.refresh.addEventListener("click", () => load(true));
  if (el.retry) el.retry.addEventListener("click", () => load(true));

  (function setLoginHref() {
    const api = window.STELNOTE;
    if (!el.login || !api || typeof api.loginHref !== "function") return;
    try { el.login.href = api.loginHref(); } catch (e) {}
  })();

  document.addEventListener("stelnote:auth", () => load(true));

  // 언어를 바꾸면 이미 그린 뱃지·안내 문구도 같은 언어로 다시 칠한다.
  document.addEventListener("stelnote:lang", () => {
    if (el.badges && !el.badges.hidden) renderBadges(guestMode);
    if (el.grid && !el.grid.hidden && rows.length) {
      renderSummary();
      renderGrid();
    }
  });

  // 로그인 콜백(코드 교환)이 끝난 뒤에 첫 조회를 시작한다.
  const ready = window.STELNOTE && window.STELNOTE.authReady;
  if (ready && typeof ready.then === "function") ready.then(() => load(false));
  else load(false);
})();
