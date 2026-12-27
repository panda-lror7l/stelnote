/* =========================================================
   STELNOTE (스텔 노트) — live.js
   라이브 페이지: 치지직 생방송 상태 + 확정 방송 일정
   상태는 chrome.js 의 loadLive() 가 stelnote-auth Worker(/live)에서 받아 옵니다.
   ========================================================= */
(function () {
  "use strict";

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const grid = $("#liveGrid");
  const empty = $("#liveEmpty");
  const skel = $("#liveSkel");
  const skelNote = $("#liveSkelNote");
  const count = $("#onAirCount");
  const stamp = $("#liveStamp");
  const errBox = $("#liveError");
  const btn = $("#liveRefresh");
  const autoEl = $("#liveAuto");
  const schedWrap = $("#schedWrap");
  const schedView = $("#schedView");
  const weekView = $("#weekView");
  const weekInner = $("#weekInner");
  const weekRange = $("#weekRange");
  const weekStat = $("#weekStat");
  const weekLegend = $("#weekLegend");
  const liveViews = $("#liveViews");

  const STAR =
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.66 12L20.53 12.04L20.14 12.22L19.52 12.57L18.71 13.12L17.76 13.85L16.74 14.72L15.71 15.71L14.72 16.74L13.85 17.76L13.12 18.71L12.57 19.52L12.22 20.14L12.04 20.53L12 20.66L11.96 20.53L11.78 20.14L11.43 19.52L10.88 18.71L10.15 17.76L9.28 16.74L8.29 15.71L7.26 14.72L6.24 13.85L5.29 13.12L4.48 12.57L3.86 12.22L3.47 12.04L3.34 12L3.47 11.96L3.86 11.78L4.48 11.43L5.29 10.88L6.24 10.15L7.26 9.28L8.29 8.29L9.28 7.26L10.15 6.24L10.88 5.29L11.43 4.48L11.78 3.86L11.96 3.47L12 3.34L12.04 3.47L12.22 3.86L12.57 4.48L13.12 5.29L13.85 6.24L14.72 7.26L15.71 8.29L16.74 9.28L17.76 10.15L18.71 10.88L19.52 11.43L20.14 11.78L20.53 11.96Z"/></svg>';
  const EYE =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const GO =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M9 7h8v8"/></svg>';
  const REFRESH =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 4v5h-5"/></svg>';
  const CAL =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="16" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17M12 13.5v5M9.5 16h5"/></svg>';

  const pad = (n) => String(n).padStart(2, "0");
  const T = (text) => {
    const i18n = window.STELNOTE && window.STELNOTE.i18n;
    return i18n && typeof i18n.t === "function" ? i18n.t(text) : text;
  };
  const esc = (v) =>
    String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtViewers = (n) => (Number(n) || 0).toLocaleString("ko-KR");

  const langOf = () => {
    const i18n = window.STELNOTE && window.STELNOTE.i18n;
    return i18n && typeof i18n.lang === "function" ? i18n.lang() : "ko";
  };

  /* ---------------- 생방송 경과 시간 ---------------- */
  const uptime = () => (window.STELNOTE && window.STELNOTE.liveUptime) || null;
  const upText = (id, long) => {
    const u = uptime();
    if (!u) return "";
    const ms = u.of(id);
    return ms == null ? "" : u.label(ms, long);
  };

  function paintUptimes() {
    $$("[data-up]").forEach((el) => {
      const id = el.getAttribute("data-up");
      const long = el.getAttribute("data-up-long") === "1";
      const text = upText(id, long);
      if (text && el.textContent !== text) el.textContent = text;
      if (text) el.hidden = false;
    });
  }
  setInterval(paintUptimes, 20000);

  /* ---------------- KST 날짜 도우미 ---------------- */
  function kstToday(offsetDays) {
    const d = new Date(Date.now() + (offsetDays || 0) * 86400000);
    try {
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit"
      }).formatToParts(d);
      const get = (t) => parts.find((p) => p.type === t).value;
      return get("year") + "-" + get("month") + "-" + get("day");
    } catch (e) {
      const k = new Date(d.getTime() + 9 * 3600000);
      return k.getUTCFullYear() + "-" + pad(k.getUTCMonth() + 1) + "-" + pad(k.getUTCDate());
    }
  }

  function longDay(dateStr) {
    const [y, m, d] = dateStr.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d, 3, 0, 0)); // KST 정오 무렵
    const wd = ["일", "월", "화", "수", "목", "금", "토"][dt.getUTCDay()];
    return m + "월 " + d + "일 (" + wd + ")";
  }

  function dayLabel(dateStr) {
    if (dateStr === kstToday(0)) return "오늘";
    if (dateStr === kstToday(1)) return "내일";
    return "예정";
  }

  const timeStr = (iso) => (iso && iso.length >= 16 ? iso.slice(11, 16) : "");

  /* ---------------- 현지 시간 ----------------
     일정 시각은 한국 시간(KST) 문자열로 온다. 보는 사람의 기기 시간대가 서울이 아니거나
     화면 언어가 한국어가 아니면, 같은 순간의 현지 시각을 작게 함께 보여 준다. */
  const SEOUL_TZ = "Asia/Seoul";
  const CLOCK_LOCALE = { ko: "ko-KR", en: "en-US", ja: "ja-JP" };
  const LOCAL_PREFIX = { ko: "현지 ", en: "local ", ja: "現地 " };
  const LOCAL_DAYWORD = {
    ko: { prev: "전날 ", next: "다음 날 " },
    en: { prev: "prev ", next: "next " },
    ja: { prev: "前日 ", next: "翌日 " }
  };

  function localZone() {
    try {
      return String(new Intl.DateTimeFormat().resolvedOptions().timeZone || "");
    } catch (e) {
      return "";
    }
  }

  function showLocal() {
    // 서울 시간대에서는 한국어·일본어 화면에 같은 시각을 두 번 보여 주지 않는다.
    // (일본은 KST와 같은 UTC+9라 대부분의 일본어 사용자에게는 늘 같은 시각이다)
    return localZone() !== SEOUL_TZ || langOf() === "en";
  }

  // "2026-12-05T17:00"(KST) 를 그 순간의 Date 로
  function kstMoment(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(String(iso || ""));
    if (!m) return null;
    return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) - 9 * 3600000);
  }

  function zoneDay(ms, zone) {
    try {
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: zone || undefined, year: "numeric", month: "2-digit", day: "2-digit"
      }).formatToParts(new Date(ms));
      const g = (t) => (parts.find((p) => p.type === t) || {}).value;
      return g("year") + "-" + g("month") + "-" + g("day");
    } catch (e) {
      const d = new Date(ms);
      return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
    }
  }

  // 같은 순간을 보는 사람의 시간대로 옮긴 시각 (표시하지 않을 때는 null)
  function localOf(iso) {
    if (!showLocal()) return null;
    const ms = kstMoment(iso);
    if (!ms) return null;
    const lang = langOf();
    const zone = localZone();
    let clock = "";
    let zoneName = "";
    try {
      const parts = new Intl.DateTimeFormat(CLOCK_LOCALE[lang] || "ko-KR", {
        timeZone: zone || undefined, hour: "2-digit", minute: "2-digit",
        hour12: lang === "en", timeZoneName: "short"
      }).formatToParts(ms);
      const g = (t) => ((parts.find((p) => p.type === t) || {}).value || "");
      const ap = g("dayPeriod");
      clock = g("hour") + ":" + g("minute") + (ap ? " " + ap : "");
      zoneName = g("timeZoneName");
    } catch (e) {
      const d = new Date(ms);
      clock = pad(d.getHours()) + ":" + pad(d.getMinutes());
    }
    if (!clock) return null;
    const kstDay = String(iso).slice(0, 10);
    const locDay = zoneDay(ms, zone);
    const words = LOCAL_DAYWORD[lang] || LOCAL_DAYWORD.ko;
    let dayWord = "";
    if (locDay && kstDay && locDay < kstDay) dayWord = words.prev;
    else if (locDay && kstDay && locDay > kstDay) dayWord = words.next;
    const prefix = LOCAL_PREFIX[lang] || LOCAL_PREFIX.ko;
    return {
      short: prefix + dayWord + clock,
      full: prefix + dayWord + clock + (zoneName ? " " + zoneName : "") + (zone ? " (" + zone + ")" : "")
    };
  }

  function paintTzNotes() {
    const on = showLocal();
    $$("#tzNote, #tzNoteToday").forEach((el) => { el.hidden = !on; });
    if (schedWrap) schedWrap.classList.toggle("is-loc", on);
    if (dayList) dayList.classList.toggle("is-loc", on);
  }

  /* ---------------- 구글 캘린더 링크 ----------------
     일정 시작(KST)에서 한 시간짜리 일정으로 만든다. StelLight 에는 끝 시각이 없다. */
  function calStamp(dateStr, plusMinutes) {
    const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(String(dateStr || ""));
    if (!m) return "";
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) + (plusMinutes || 0) * 60000);
    return String(d.getUTCFullYear()) + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) +
      "T" + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + "00";
  }

  function calUrl(row) {
    const start = calStamp(row.start, 0);
    if (!start) return "";
    const who = row.name && row.name !== row.member ? row.name : row.member;
    const lines = [
      who + " 방송",
      row.remark || "",
      "치지직: " + (row.url || "https://chzzk.naver.com/"),
      "확정 일정 출처 StelLight · 스텔 노트에서 추가",
      "방송 시간은 사정에 따라 바뀔 수 있어요."
    ];
    return "https://calendar.google.com/calendar/render?action=TEMPLATE" +
      "&text=" + encodeURIComponent("스텔라이브 · " + who + " — " + (row.title || "방송")) +
      "&dates=" + start + "/" + calStamp(row.start, 60) +
      "&ctz=" + encodeURIComponent("Asia/Seoul") +
      "&details=" + encodeURIComponent(lines.filter(Boolean).join("\n"));
  }

  /* ---------------- 불러오는 동안의 스켈레톤 ----------------
     처음 데이터가 도착하면 카드 모양 플레이스홀더를 조용히 치우고 진짜 카드를 그린다.
     응답이 오지 않는 경우에도 영원히 기다리지 않도록 15초 뒤 한 번 정리한다. */
  let skelDone = false;
  function dropSkeleton() {
    if (skelDone) return;
    skelDone = true;
    if (skel) skel.hidden = true;
    if (skelNote) skelNote.hidden = true;
  }
  setTimeout(() => {
    if (skelDone) return;
    dropSkeleton();
    if (errBox) errBox.hidden = false;
    if (empty) empty.hidden = true;
  }, 15000);

  /* ---------------- 지금 생방송 ---------------- */
  function renderLive(live) {
    dropSkeleton();
    const n = live.length;
    if (count) {
      count.dataset.onair = String(n);
      count.innerHTML =
        '<span class="live-dot" aria-hidden="true"></span>' +
        "ON AIR <strong>" + n + "</strong>명";
    }

    if (!n) {
      grid.innerHTML = "";
      grid.hidden = true;
      empty.hidden = false;
      return;
    }
    empty.hidden = true;
    grid.hidden = false;
    grid.innerHTML = live.map((row) => {
      const color = /^#[0-9a-f]{3,8}$/i.test(row.color || "") ? row.color : "#ad97f3";
      const who = row.name + (row.gen ? " · " + row.gen + (row.unit && row.gen !== "설립자" ? " " + row.unit : "") : "");
      const up = upText(row.id, false);
      return (
        '<article class="livecard" style="--c:' + color + '">' +
          '<div class="livecard__thumb">' +
            (row.img
              ? '<img src="' + esc(row.img) + '" alt="" width="480" height="480" loading="lazy" decoding="async">'
              : '<span class="livecard__star">' + STAR + "</span>") +
            '<span class="livecard__tag"><span class="dot" aria-hidden="true"></span>ON AIR</span>' +
            (up ? '<span class="livecard__up" data-up="' + esc(row.id) + '" title="' + esc(T("방송 시작 후")) + '">' + esc(up) + "</span>" : "") +
            '<span class="livecard__viewers" title="시청자 수">' + EYE + fmtViewers(row.viewers) + "</span>" +
          "</div>" +
          '<div class="livecard__body">' +
            '<p class="livecard__who"><i aria-hidden="true"></i>' + esc(who) + "</p>" +
            '<p class="livecard__title">' + esc(row.title) + "</p>" +
            (row.category ? '<p class="livecard__cat">' + esc(row.category) + "</p>" : "") +
            '<div class="livecard__actions">' +
              '<a class="livecard__btn" href="' + esc(row.url || "https://chzzk.naver.com/") + '" target="_blank" rel="noopener">' +
                "치지직에서 보기 " + GO + "</a>" +
            "</div>" +
          "</div>" +
        "</article>"
      );
    }).join("");
    bindThumbs();
    paintUptimes();
  }

  // 사진이 안 뜨면 별 아이콘으로 대체
  function bindThumbs() {
    $$(".livecard__thumb img").forEach((img) => {
      img.addEventListener("error", () => {
        const wrap = img.parentNode;
        img.remove();
        if (wrap && !$(".livecard__star", wrap)) {
          const star = document.createElement("span");
          star.className = "livecard__star";
          star.innerHTML = STAR;
          wrap.insertBefore(star, wrap.firstChild);
        }
      }, { once: true });
    });
  }

  /* ---------------- 확정 방송 일정 ---------------- */
  let lastSchedules = [];
  let schedPainted = false;
  function renderSchedules(rows) {
    if (!schedWrap) return;
    schedPainted = true;
    lastSchedules = rows || [];
    paintTzNotes();
    if (!rows || !rows.length) {
      schedWrap.innerHTML = '<p class="sched__none">아직 확정된 일정이 없어요. 새 일정이 올라오면 여기에 표시돼요.</p>';
      return;
    }
    const groups = [];
    const byDay = {};
    rows.forEach((row) => {
      const day = String(row.start || "").slice(0, 10);
      if (!day) return;
      if (!byDay[day]) {
        byDay[day] = [];
        groups.push(day);
      }
      byDay[day].push(row);
    });

    schedWrap.innerHTML = groups.map((day) => {
      const items = byDay[day].map((row) => {
        const color = /^#[0-9a-f]{3,8}$/i.test(row.color || "") ? row.color : "#ad97f3";
        const loc = localOf(row.start);
        return (
          '<li class="sched__item" style="--c:' + color + '">' +
            '<span class="sched__time">' + esc(timeStr(row.start)) +
              (loc ? '<small class="sched__loc" title="' + esc(loc.full) + '">' + esc(loc.short) + "</small>" : "") +
            "</span>" +
            '<span class="sched__body">' +
              '<span class="sched__who"><i aria-hidden="true"></i>' + esc(row.member) +
                (row.name && row.name !== row.member ? " · " + esc(row.name) : "") + "</span>" +
              '<span class="sched__title">' + esc(row.title) + "</span>" +
              (row.remark ? '<span class="sched__remark">' + esc(row.remark) + "</span>" : "") +
              (calUrl(row)
                ? '<a class="sched__cal" href="' + esc(calUrl(row)) + '" target="_blank" rel="noopener" title="' + esc(T("구글 캘린더에 추가")) + '">' +
                  CAL + "<span>" + T("캘린더에 추가") + "</span></a>"
                : "") +
            "</span>" +
          "</li>"
        );
      }).join("");
      return (
        '<div class="sched__group">' +
          '<div class="sched__head">' +
            '<h3 class="sched__day"><b>' + dayLabel(day) + "</b>" + longDay(day) + "</h3>" +
            '<span class="sched__count">' + byDay[day].length + "건</span>" +
          "</div>" +
          '<ul class="sched__items">' + items + "</ul>" +
        "</div>"
      );
    }).join("");
  }

  /* ---------------- 이번 주 주간 시간표 ----------------
     /api/week 이번 주 월 00:00 ~ 다음 월 00:00 확정 일정을 받아 7열 시간축으로 그린다.
     StelLight 에 종료 시각이 없어 한 방송을 1시간으로 그리고, 겹치면 칸을 가로로 나눈다. */
  const WEEK_API = "https://stelnote-auth.stelnote.workers.dev/api/week";
  const WEEK_KEY = "stellnote-live-view";
  const DAY_NAMES = {
    ko: ["월", "화", "수", "목", "금", "토", "일"],
    en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    ja: ["月", "火", "水", "木", "金", "土", "日"]
  };
  const dayNames = () => DAY_NAMES[langOf()] || DAY_NAMES.ko;
  const DAWN_FROM = 6;      // 0~5시는 자정 이후 띠로 처리
  const PX_HOUR = 40;

  let weekCache = null;
  let weekPromise = null;

  const minutesOf = (start) => {
    const h = Number(String(start).slice(11, 13));
    const m = Number(String(start).slice(14, 16));
    return (isFinite(h) ? h : 0) * 60 + (isFinite(m) ? m : 0);
  };
  // 달력 시각을 시간축 위 좌표로. 0~5시는 24~29 로 이어 붙인다.
  const axisMinutes = (start) => {
    const raw = minutesOf(start);
    return raw < DAWN_FROM * 60 ? raw + 24 * 60 : raw;
  };

  function addDays(dateStr, n) {
    const [y, m, d] = dateStr.split("-").map(Number);
    const t = new Date(Date.UTC(y, m - 1, d) + n * 86400000);
    return t.getUTCFullYear() + "-" + pad(t.getUTCMonth() + 1) + "-" + pad(t.getUTCDate());
  }

  function weekWindows(items) {
    let mainMin = 24, mainMax = 0, dawnMax = 0, hasDawn = false;
    items.forEach((it) => {
      const mins = minutesOf(it.start);
      const h = Math.floor(mins / 60);
      if (h < DAWN_FROM) { hasDawn = true; dawnMax = Math.max(dawnMax, h + 1); }      else { mainMin = Math.min(mainMin, h); mainMax = Math.max(mainMax, h + 1); }
    });
    if (mainMin > mainMax) { mainMin = 18; mainMax = 23; }
    const startH = Math.max(DAWN_FROM, Math.min(mainMin, 22) - 1);
    const endH = hasDawn ? 24 : Math.min(24, Math.max(mainMax, startH + 4) + 1);
    const dawnRows = hasDawn ? Math.min(7, dawnMax + 1) : 0;
    return { startH: startH, endH: endH, dawnRows: dawnRows };
  }

  // 하루치 일정을 서로 겹치는 무리로 나누고, 무리 안에서 칸(lane)을 배정한다.
  function layoutDay(items) {
    const list = items.slice().sort((a, b) => a.axis - b.axis || a.id - b.id);
    const out = [];
    let cluster = [];
    let clusterEnd = -1;
    const flush = () => {
      if (!cluster.length) return;
      const lanes = [];
      cluster.forEach((it) => {
        let lane = lanes.findIndex((end) => end <= it.axis);
        if (lane === -1) { lane = lanes.length; lanes.push(0); }
        lanes[lane] = it.axis + 60;
        it.lane = lane;
      });
      cluster.forEach((it) => { it.lanes = lanes.length; out.push(it); });
      cluster = [];
      clusterEnd = -1;
    };
    list.forEach((it) => {
      if (cluster.length && it.axis >= clusterEnd) flush();
      cluster.push(it);
      clusterEnd = Math.max(clusterEnd, it.axis + 60);
    });
    flush();
    return out;
  }

  function blockHtml(it, win) {
    const topMin = it.axis - win.startH * 60;
    const total = (win.endH - win.startH + win.dawnRows) * 60;
    if (topMin < 0 || topMin >= total) return "";
    const height = Math.min(60, total - topMin);
    const share = 100 / it.lanes;
    const color = /^#[0-9a-f]{3,8}$/i.test(it.color || "") ? it.color : "#ad97f3";
    const hhmm = String(it.start).slice(11, 16);
    const loc = localOf(it.start);
    const label = (it.member || it.name || "") + " · " + hhmm + (loc ? " · " + loc.full : "") + " · " + (it.title || "");
    const past = it.start < kstNowStamp() ? " is-past" : "";
    const tight = it.lanes >= 3;
    const body = tight
      ? "<b>" + esc(it.member || it.name || "") + "</b>"
      : "<b>" + esc(it.member || it.name || "") + "</b>" +
        "<span>" + esc(hhmm + (loc ? " · " + loc.short : "")) + "</span>" +
        (it.lanes === 2 ? "" : "<em>" + esc(it.title || "") + "</em>");
    return '<a class="wk__blk' + past + (tight ? " is-tight" : "") + '" href="' + esc(it.url || "https://chzzk.naver.com/") + '" target="_blank" rel="noopener" ' +
      'style="--c:' + color + ";top:" + (topMin / 60) * PX_HOUR + "px;height:" + Math.max(22, (height / 60) * PX_HOUR - 3) + "px;" +
      "left:calc(" + (it.lane * share).toFixed(3) + "% + 2px);width:calc(" + share.toFixed(3) + "% - 4px)" + '" ' +
      'title="' + esc(label) + '" aria-label="' + esc(label) + '">' + body +
      "</a>";
  }

  // 지금 시각(KST)을 "YYYY-MM-DDTHH:MM:SS" 모양으로. 문자열 비교로 지난 일정을 가른다.
  function kstNowStamp() {
    try {
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit",
        hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false
      }).formatToParts(new Date());
      const g = (t) => (parts.find((p) => p.type === t) || {}).value;
      return g("year") + "-" + g("month") + "-" + g("day") + "T" + (g("hour") === "24" ? "00" : g("hour")) + ":" + g("minute") + ":" + g("second");
    } catch (e) {
      const k = new Date(Date.now() + 9 * 3600000);
      return k.getUTCFullYear() + "-" + pad(k.getUTCMonth() + 1) + "-" + pad(k.getUTCDate()) +
        "T" + pad(k.getUTCHours()) + ":" + pad(k.getUTCMinutes()) + ":" + pad(k.getUTCSeconds());
    }
  }

  function renderWeek(data) {
    if (!weekInner) return;
    const items = ((data && data.items) || []).filter((it) => it && it.start).map((it) => Object.assign({}, it, {
      axis: axisMinutes(it.start)
    }));

    const today = kstToday(0);
    let weekStart = data && data.weekStart ? String(data.weekStart).slice(0, 10) : "";
    if (!weekStart) {
      const back = (new Date(today + "T00:00:00Z").getUTCDay() + 6) % 7;
      weekStart = addDays(today, -back);
    }
    const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

    if (weekRange) {
      const a = days[0].split("-").map(Number);
      const b = days[6].split("-").map(Number);
      weekRange.innerHTML = T("이번 주") + " <small>" + (a[1] + "." + pad(a[2]) + " – " + b[1] + "." + pad(b[2])) + "</small>";
    }
    if (weekStat) {
      const todayCount = items.filter((it) => String(it.start).slice(0, 10) === today).length;
      weekStat.textContent = T("확정") + " " + items.length + T("건") + " · " + T("오늘") + " " + todayCount + T("건");
    }

    if (!items.length) {
      weekInner.innerHTML = '<p class="wk__loading">' + T("이번 주에는 아직 확정된 일정이 없어요.") + "</p>";
      if (weekLegend) weekLegend.innerHTML = "";
      return;
    }

    const win = weekWindows(items);
    const rows = [];
    for (let h = win.startH; h < win.endH + win.dawnRows; h++) {
      let label;
      if (h < 24) label = pad(h) + ":00";
      else label = pad(h - 24) + ":00";
      rows.push({ h: h, label: label, dawn: h >= 24, mid: h === 12 });
    }

    const byDay = {};
    days.forEach((d) => { byDay[d] = []; });
    items.forEach((it) => {
      const day = String(it.start).slice(0, 10);
      if (byDay[day]) byDay[day].push(it);
    });

    const nowStamp = kstNowStamp();
    const nowMin = minutesOf(nowStamp);
    const nowTop = ((nowMin < DAWN_FROM * 60 ? nowMin + 1440 : nowMin) - win.startH * 60) / 60 * PX_HOUR;

    const head =
      '<div class="wk__head"><div class="wk__pad"></div>' +
      days.map((d, i) => {
        const isToday = d === today;
        const [, mm, dd] = d.split("-");
        return '<div class="wk__day' + (isToday ? " is-today" : "") + '"><b>' + dayNames()[i] + "</b><span>" + mm + "." + dd + "</span></div>";
      }).join("") +
      "</div>";

    const axis = '<div class="wk__axis">' + rows.map((r) =>
      '<div class="wk__cell' + (r.dawn ? " wk__cell--dawn" : "") + (r.mid ? " wk__cell--mid" : "") + '"><i>' + r.label + "</i></div>"
    ).join("") + "</div>";

    const cols = days.map((d, i) => {
      const list = layoutDay(byDay[d] || []);
      const blocks = list.map((it) => blockHtml(it, win)).join("");
      const free = !list.length ? '<span class="wk__free">' + T("일정 없음") + "</span>" : "";
      const now = d === today && nowTop >= 0 && nowTop <= rows.length * PX_HOUR
        ? '<span class="wk__now" style="top:' + nowTop.toFixed(1) + 'px"></span>' : "";
      return '<div class="wk__col' + (d === today ? " is-today" : "") + (i >= 5 ? " is-weekend" : "") + '">' + free + blocks + now + "</div>";
    }).join("");

    weekInner.innerHTML = head + '<div class="wk__body">' + axis + cols + "</div>";

    if (weekLegend) {
      const seen = [];
      items.forEach((it) => {
        const hit = seen.find((s) => s.id === it.memberId);
        if (hit) { hit.n += 1; return; }
        seen.push({ id: it.memberId, name: it.member || it.name, color: it.color, n: 1 });
      });
      weekLegend.innerHTML = seen.sort((a, b) => b.n - a.n).map((s) =>
        '<span class="wk__chip" style="--c:' + (/^#[0-9a-f]{3,8}$/i.test(s.color || "") ? s.color : "#ad97f3") + '"><i></i>' +
        esc(s.name || "") + " " + s.n + "</span>"
      ).join("");
    }
  }

  function loadWeek(force) {
    if (weekCache && !force && Date.now() - weekCache.at < 5 * 60000) {
      renderWeek(weekCache.data);
      return Promise.resolve(weekCache.data);
    }
    if (weekPromise) return weekPromise;
    weekPromise = fetch(WEEK_API, { cache: "no-store" })
      .then((res) => { if (!res.ok) throw new Error("HTTP " + res.status); return res.json(); })
      .then((data) => {
        if (!data || data.ok === false || !Array.isArray(data.items)) throw new Error("bad-week");
        weekCache = { at: Date.now(), data: data };
        return data;
      })
      .catch(() => null)
      .then((data) => {
        weekPromise = null;
        if (data) renderWeek(data);
        else if (weekInner) weekInner.innerHTML = '<p class="wk__loading">' + T("이번 주 시간표를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.") + "</p>";
        return data;
      });
    return weekPromise;
  }

  function setView(view, remember) {
    const week = view === "week";
    if (schedView) schedView.hidden = week;
    if (weekView) weekView.hidden = !week;
    if (liveViews) {
      $$("[data-sview]", liveViews).forEach((b) => {
        const on = b.getAttribute("data-sview") === (week ? "week" : "list");
        b.classList.toggle("is-on", on);
        b.setAttribute("aria-selected", String(on));
      });
    }
    if (remember) { try { localStorage.setItem(WEEK_KEY, week ? "week" : "list"); } catch (e) {} }
    if (week) loadWeek(false);
  }

  if (liveViews) {
    liveViews.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-sview]");
      if (!btn) return;
      setView(btn.getAttribute("data-sview"), true);
    });
  }

  /* ---------------- 오늘의 방송 타임라인 ----------------
     세 가지를 한 줄로 그린다.
       1) 지금 켜져 있는 생방송의 시작 시각(openDate)
       2) 이 브라우저가 본 기록 (chrome.js 가 이 기기에만 남긴다)
       3) 오늘 확정 일정
     실제로 켠 시각을 아는 쪽을 먼저 두고, 같은 방송이면 일정은 겹쳐 그리지 않는다. */
  const dayRail = $("#dayRail");
  const dayList = $("#dayList");
  const dayDate = $("#dayDate");
  const dayStat = $("#dayStat");
  const MONTH_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  let lastLive = null;

  function dayLog() {
    const api = window.STELNOTE && window.STELNOTE.liveLog;
    return api && typeof api.read === "function" ? api.read(kstToday(0)) : {};
  }

  function colorOf(v) {
    return /^#[0-9a-f]{3,8}$/i.test(v || "") ? v : "#ad97f3";
  }

  // 타임라인의 이름도 지금 언어를 따른다(영어·일본어는 로마자 이름).
  function namePair(id, full, short) {
    const data = window.PORTAL_DATA || {};
    const list = Array.isArray(data.members) ? data.members : [];
    const m = list.find((x) => x && x.id === id);
    if (!m || langOf() === "ko") return { who: full || short || id, short: short || full || id };
    const en = m.nameEn || m.name || full;
    return { who: en, short: String(en).split(" ").pop() };
  }

  function collectToday(data) {
    const day = kstToday(0);
    const nowMin = minutesOf(kstNowStamp());
    const events = [];
    const byMember = {};

    // 1) 이 브라우저가 본 기록 — 켠 시각과 마지막으로 본 시각
    const log = dayLog();
    Object.keys(log).forEach((id) => {
      const r = log[id] || {};
      const start = String(r.start || "");
      if (!start || start.slice(0, 10) !== day) return;
      const from = minutesOf(start);
      const to = Math.min(nowMin, Math.max(from + 5, minutesOf(String(r.last || start))));
      const names = namePair(id, r.name, r.member);
      const ev = {
        memberId: id,
        who: names.who,
        short: names.short,
        color: colorOf(r.color),
        title: r.title || "",
        url: r.url || "",
        start: start,
        startMin: from,
        endMin: Math.max(from + 20, to),
        kind: "seen"
      };
      byMember[id] = ev;
      events.push(ev);
    });

    // 2) 지금 방송 중 — 같은 방송을 기록에서도 봤다면 그 기록을 그대로 쓴다
    ((data && data.live) || []).forEach((row) => {
      if (!row || !row.id) return;
      const start = String(row.openDate || "").slice(0, 19).replace(" ", "T");
      if (!start || start.slice(0, 10) !== day) return;
      const cur = byMember[row.id];
      if (cur && Math.abs(cur.startMin - minutesOf(start)) <= 5) {
        cur.kind = "live";
        cur.endMin = Math.max(nowMin, cur.startMin + 20);
        if (row.title) cur.title = String(row.title);
        if (row.url) cur.url = String(row.url);
        return;
      }
      const ev = {
        memberId: row.id,
        who: namePair(row.id, row.name, row.member).who,
        short: namePair(row.id, row.name, row.member).short,
        color: colorOf(row.color),
        title: row.title || "",
        url: row.url || "",
        start: start,
        startMin: minutesOf(start),
        endMin: Math.max(nowMin, minutesOf(start) + 20),
        kind: "live"
      };
      byMember[row.id] = ev;
      events.push(ev);
    });

    // 3) 오늘 확정 일정 — 이미 켠/scheduled 시각이 기록과 가까우면 중복으로 넣지 않는다
    ((data && data.schedules) || []).forEach((row) => {
      if (!row || !row.start) return;
      const start = String(row.start).slice(0, 19);
      if (start.slice(0, 10) !== day) return;
      const at = minutesOf(start);
      const hit = events.find((ev) => ev.memberId === row.memberId && Math.abs(ev.startMin - at) <= 120);
      if (hit) {
        if (!hit.title && row.title) hit.title = String(row.title);
        return;
      }
      events.push({
        memberId: row.memberId || "",
        who: namePair(row.memberId, row.name, row.member).who,
        short: namePair(row.memberId, row.name, row.member).short,
        color: colorOf(row.color),
        title: row.title || "",
        url: row.url || "",
        start: start,
        startMin: at,
        endMin: Math.min(1440, at + 60),
        kind: at > nowMin ? "up" : "past"
      });
    });

    return events.sort((a, b) => a.startMin - b.startMin || a.who.localeCompare(b.who));
  }

  function dayDateLabel() {
    const [y, m, d] = kstToday(0).split("-").map(Number);
    const wd = new Date(Date.UTC(y, m - 1, d, 3)).getUTCDay();
    const names = DAY_NAMES[langOf()] || DAY_NAMES.ko;
    const w = names[(wd + 6) % 7];
    if (langOf() === "en") return MONTH_EN[m - 1] + " " + d + " (" + w + ") · KST";
    if (langOf() === "ja") return m + "月" + d + "日（" + w + "）· KST";
    return m + "월 " + d + "일 (" + w + ") · KST";
  }

  function renderDayRail(events, nowMin) {
    if (!dayRail) return;
    const ticks = [0, 3, 6, 9, 12, 15, 18, 21, 24];
    const laneEnd = [];
    const placed = events.map((ev) => {
      let lane = laneEnd.findIndex((end) => end <= ev.startMin);
      if (lane === -1) { lane = laneEnd.length; laneEnd.push(0); }
      laneEnd[lane] = Math.max(laneEnd[lane], ev.endMin);
      return Object.assign({}, ev, { lane: lane });
    });
    const lanes = Math.max(1, laneEnd.length);
    const pct = (min) => Math.max(0, Math.min(100, (min / 1440) * 100));
    const railW = dayRail.clientWidth || 840;

    dayRail.innerHTML =
      '<div class="dayrail__ruler">' + ticks.map((h) =>
        '<span style="left:' + ((h / 24) * 100).toFixed(3) + '%">' + pad(h) + "</span>"
      ).join("") + "</div>" +
      '<div class="dayrail__track" style="--h:' + (lanes * 32 + 10) + 'px">' +
        placed.map((ev) => {
          const left = pct(ev.startMin);
          const width = Math.max(1.8, pct(ev.endMin) - left);
          const wpx = (width / 100) * railW;
          const cls = ev.kind === "live" ? " is-live" : ev.kind === "up" ? " is-up" : ev.kind === "past" ? " is-past" : "";
          const loc = localOf(ev.start);
          const label = timeStr(ev.start) + (loc ? " (" + loc.full + ")" : "") + " " + ev.who + (ev.title ? " · " + ev.title : "");
          return '<a class="dayblk' + cls + '" href="' + esc(ev.url || "https://chzzk.naver.com/") + '" target="_blank" rel="noopener" ' +
            'style="--c:' + ev.color + ";left:" + left.toFixed(3) + "%;width:" + width.toFixed(3) + "%;--t:" + (5 + ev.lane * 32) + 'px" ' +
            'title="' + esc(label) + '" aria-label="' + esc(label) + '">' +
            (wpx >= 33 ? "<b>" + esc(ev.short || ev.who) + "</b>" : "") +
            (wpx >= 78 ? "<em>" + esc(timeStr(ev.start)) + "</em>" : "") +
          "</a>";
        }).join("") +
        '<span class="dayrail__now" style="left:' + pct(nowMin).toFixed(3) + '%"></span>' +
      "</div>";

    // 좁은 화면에서는 지금 시각이나 가장 가까운 일정이 보이도록 한 번만 옮겨 준다.
    const box = dayRail.parentNode;
    if (box && placed.length && box.scrollWidth > box.clientWidth + 8 && !dayRail.dataset.panned) {
      dayRail.dataset.panned = "1";
      const next = placed.find((ev) => ev.startMin >= nowMin);
      let focus = nowMin;
      if (next && next.startMin - nowMin > 180) focus = Math.max(0, next.startMin - 40);
      else if (!next && placed.length) focus = Math.max(0, placed[placed.length - 1].startMin - 40);
      const px = (pct(focus) / 100) * (dayRail.offsetWidth || railW);
      box.scrollLeft = Math.max(0, Math.min(box.scrollWidth - box.clientWidth, px - box.clientWidth * 0.18));
    }
  }

  function renderDayList(events) {
    if (!dayList) return;
    if (!events.length) {
      dayList.innerHTML = '<li class="daylist__empty">' + esc(T("오늘은 아직 방송 기록이 없어요. 방송이 시작되면 여기에 바로 쌓여요.")) + "</li>";
      return;
    }
    const chip = (ev) =>
      ev.kind === "live" ? '<span class="dayrow__chip is-live">' + esc(T("방송 중")) + "</span>"
        : ev.kind === "up" ? '<span class="dayrow__chip is-up">' + esc(T("예정")) + "</span>"
          : ev.kind === "seen" ? '<span class="dayrow__chip">' + esc(T("방송 기록")) + "</span>"
            : '<span class="dayrow__chip">' + esc(T("지난 일정")) + "</span>";
    dayList.innerHTML = events.map((ev) => {
      const loc = localOf(ev.start);
      const inner =
        '<span class="dayrow__time">' + esc(timeStr(ev.start)) +
          (loc ? '<small class="dayrow__loc">' + esc(loc.short) + "</small>" : "") +
        "</span>" +
        '<span class="dayrow__dot" style="--c:' + ev.color + '" aria-hidden="true"></span>' +
        '<span class="dayrow__body">' +
          '<span class="dayrow__name">' + esc(ev.who) + "</span>" +
          (ev.title ? '<span class="dayrow__title">' + esc(ev.title) + "</span>" : "") +
        "</span>" + chip(ev);
      const url = ev.url || "https://chzzk.naver.com/";
      return '<li><a class="dayrow" href="' + esc(url) + '" target="_blank" rel="noopener" ' +
        'title="' + esc(ev.who + " · " + timeStr(ev.start) + (ev.title ? " · " + ev.title : "")) + '">' + inner + "</a></li>";
    }).join("");
  }

  function renderToday(data) {
    if (!dayRail && !dayList) return;
    lastLive = data || lastLive;
    const events = collectToday(lastLive || {});
    const nowMin = minutesOf(kstNowStamp());
    renderDayRail(events, nowMin);
    renderDayList(events);
    if (dayDate) dayDate.textContent = dayDateLabel();
    if (dayStat) {
      const liveN = events.filter((e) => e.kind === "live").length;
      const upN = events.filter((e) => e.kind === "up").length;
      const seenN = events.filter((e) => e.kind === "seen").length;
      const lang = langOf();
      const nowText = kstNowStamp().slice(11, 16);
      dayStat.textContent = lang === "en"
        ? "Now " + nowText + " · " + liveN + " live · " + upN + " scheduled · " + seenN + " recorded here"
        : lang === "ja"
          ? "いま " + nowText + " · 配信中 " + liveN + "人 · 予定 " + upN + "件 · 記録 " + seenN + "件"
          : "지금 " + nowText + " · 방송 중 " + liveN + "명 · 예정 " + upN + "건 · 기록 " + seenN + "건";
    }
  }

  document.addEventListener("stelnote:livelog", () => renderToday(lastLive || {}));

  /* ---------------- 그리기 ---------------- */
  function paintTitle(live) {
    const lang = langOf();
    const base = lang === "en" ? "Live · StelNote" : lang === "ja" ? "ライブ · StelNote" : "라이브 · StelNote";
    document.title = (live && live.length)
      ? (lang === "en" ? live.length + " live now · "
        : lang === "ja" ? "🔴 " + live.length + "人が配信中 · "
        : "🔴 " + live.length + "명 방송 중 · ") + base
      : base;
  }

  function render(data) {
    const live = (data && data.live) || [];
    renderLive(live);
    renderSchedules((data && data.schedules) || []);
    renderToday(data);

    const failed = data && data.ok === false;
    if (errBox) errBox.hidden = !failed;
    if (failed && !live.length) {
      empty.hidden = true;
      if (count) { delete count.dataset.onair; count.textContent = "ON AIR —"; }
    }
    if (failed && !lastSchedules.length && schedWrap) {
      schedWrap.textContent = T("일정 정보를 확인하지 못했어요.");
    }
    if (stamp) {
      const raw = String((data && data.checkedAt) || "");
      const zoned = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw);
      const ms = zoned ? Date.parse(raw) : NaN;
      const clock = Number.isFinite(ms)
        ? new Date(ms + 9 * 3600000).toISOString().slice(11, 16)
        : (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(raw) ? raw.slice(11, 16) : "");
      stamp.textContent = clock ? T("마지막 확인") + " " + clock + " (KST)" : "";
    }
    paintTitle(live);
    paintUptimes();
  }

  function setBusy(on) {
    if (btn) btn.classList.toggle("is-busy", !!on);
    busy = !!on;
    paintAuto();
  }

  function refresh() {
    if (!window.STELNOTE || !window.STELNOTE.loadLive) return;
    setBusy(true);
    window.STELNOTE.loadLive(true); // stelnote:live에서 그리기와 busy 해제를 담당
  }

  // 첫 데이터는 chrome.js 가 이미 요청해 두었다. 도착 전에 열어도 놓치지 않게 둘 다 받는다.
  let painted = false;
  document.addEventListener("stelnote:live", (e) => {
    painted = true;
    setBusy(false);
    render(e.detail || {});
  });
  if (window.STELNOTE && window.STELNOTE.loadLive) {
    window.STELNOTE.loadLive().then((data) => {
      if (!painted) render(data || {});
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (painted && lastLive) paintTitle(lastLive.live);
  });

  if (btn) {
    btn.innerHTML = REFRESH + T("지금 새로고침");
    btn.addEventListener("click", refresh);
    btn.removeAttribute("aria-busy");
  }

  // 탭으로 돌아왔을 때, 또는 보이는 동안 1분이 지났으면 새로 받는다(숨긴 탭에서는 쉼).
  let last = Date.now();

  /* ---------------- 자동 갱신 카운트다운 ----------------
     아래 자동 새로고침(45초 간격)이 다음에 도는 시각을 그대로 보여 준다. */
  let busy = false;
  const AUTO_MS = 45000;
  function paintAuto() {
    if (!autoEl) return;
    const lang = langOf();
    if (busy) {
      autoEl.textContent = lang === "en" ? "Refreshing…" : lang === "ja" ? "更新中…" : "갱신 중…";
      autoEl.classList.add("is-busy");
      return;
    }
    autoEl.classList.remove("is-busy");
    const left = Math.max(0, Math.ceil((last + AUTO_MS - Date.now()) / 1000));
    autoEl.textContent = lang === "en" ? "Auto refresh in " + left + "s"
      : lang === "ja" ? left + "秒後に自動更新"
      : left + "초 후 자동 갱신";
  }
  paintAuto();
  setInterval(() => { if (!document.hidden) paintAuto(); }, 1000);

  document.addEventListener("stelnote:live", () => { last = Date.now(); paintAuto(); });
  setInterval(() => {
    if (document.hidden) return;
    if (Date.now() - last < 45000) return;
    refresh();
  }, 15000);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) return;
    if (Date.now() - last > 60000) refresh();
    if (weekView && !weekView.hidden) loadWeek(false);
  });

  // 지난번에 고른 보기 방식으로 시작한다.
  (function startView() {
    let saved = "list";
    try { saved = localStorage.getItem(WEEK_KEY) === "week" ? "week" : "list"; } catch (e) {}
    if (saved === "week") setView("week", false);
  })();

  // "지금" 줄과 지난 일정 표시를 1분마다 다시 맞춘다(탭이 숨겨져 있으면 쉼).
  setInterval(() => {
    if (document.hidden) return;
    renderToday(lastLive || {});
    if (weekView && !weekView.hidden) loadWeek(false);
  }, 60000);
  renderToday(null);
  paintTzNotes();

  /* ---------------- 방송 알림 설정 ----------------
     chrome.js 가 알림 판단을 맡고, 이 화면은 켜고 끄기·멤버 고르기만 한다. */
  const DATA = window.PORTAL_DATA || {};
  const alertToggle = $("#alertToggle");
  const alertState = $("#alertState");
  const alertChips = $("#alertMembers");
  const alertNote = $("#alertNote");

  const alertApi = () => (window.STELNOTE && window.STELNOTE.liveAlert) || null;

  // 아이폰 사파리 일반 탭처럼 알림 자체를 쓸 수 없는 곳: 누르면 왜 안 되는지 알려 준다.
  const ALERT_IOS_HINT = "아이폰에서는 공유 버튼 → ‘홈 화면에 추가’로 연 뒤에 방송 알림을 켤 수 있어요.";

  let alertToastTimer = 0;
  function alertToast(message) {
    let el = document.getElementById("liveToast");
    if (!el) {
      el = document.createElement("div");
      el.id = "liveToast";
      el.className = "toast toast--note";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add("is-on");
    clearTimeout(alertToastTimer);
    alertToastTimer = setTimeout(function () { el.classList.remove("is-on"); }, 5600);
  }
  const alertMembers = () => {
    const list = Array.isArray(DATA.members) ? DATA.members.slice() : [];
    if (DATA.founder) list.push(DATA.founder);
    return list.filter((m) => m && m.id);
  };

  function paintAlert(settings) {
    if (!alertToggle) return;
    const conf = settings || (alertApi() ? alertApi().get() : { on: false, members: [] });
    const state = alertApi() ? alertApi().state() : "unsupported";
    alertToggle.checked = !!conf.on && state === "granted";
    if (alertState) alertState.textContent = alertToggle.checked ? T("켜짐") : T("꺼짐");

    if (alertChips) {
      const all = !conf.members.length;
      alertChips.innerHTML =
        '<button class="alertchip alertchip--all' + (all ? " is-on" : "") + '" type="button" data-alert="all" aria-pressed="' + all + '">' +
          '<span class="alertchip__dot" aria-hidden="true"></span>' + T("모든 멤버") + "</button>" +
        alertMembers().map((m) => {
          const on = conf.members.indexOf(m.id) !== -1;
          return '<button class="alertchip' + (on ? " is-on" : "") + '" type="button" data-alert="' + m.id + '" aria-pressed="' + on + '" style="--c:' + m.color + '">' +
            '<span class="alertchip__dot" aria-hidden="true"></span>' + (m.id === (DATA.founder || {}).id ? m.name : m.short || m.name) + "</button>";
        }).join("");
    }

    if (alertNote) {
      if (state === "unsupported") alertNote.textContent = T(ALERT_IOS_HINT);
      else if (state === "denied") alertNote.textContent = T("브라우저 알림이 꺼져 있어요. 주소창 옆 자물쇠에서 알림을 허용해 주세요.");
      else if (!conf.on) alertNote.textContent = T("알림을 켜면 브라우저가 권한을 물어봐요.");
      else alertNote.textContent = T("켜 두면 사이트를 여는 동안 새 방송을 60초마다 확인해요. 앱을 완전히 닫으면 알림이 오지 않아요.");
    }
  }

  if (alertToggle && alertApi()) {
    alertToggle.addEventListener("change", () => {
      const api = alertApi();
      if (!alertToggle.checked) {
        paintAlert(api.set({ on: false, members: api.get().members }));
        return;
      }
      // 알림을 쓸 수 없는 환경(아이폰 사파리 일반 탭 등)은 스위치를 되돌리고 이유를 띄운다.
      const now = api.state();
      if (now === "unsupported" || now === "denied") {
        alertToggle.checked = false;
        paintAlert(api.set({ on: false, members: api.get().members }));
        alertToast(T(now === "denied"
          ? "브라우저 알림이 꺼져 있어요. 주소창 옆 자물쇠에서 알림을 허용해 주세요."
          : ALERT_IOS_HINT));
        return;
      }
      api.request().then((state) => {
        if (state !== "granted") {
          alertToggle.checked = false;
          paintAlert(api.set({ on: false, members: api.get().members }));
          alertToast(T(state === "unsupported" ? ALERT_IOS_HINT
            : "브라우저 알림이 꺼져 있어요. 주소창 옆 자물쇠에서 알림을 허용해 주세요."));
          return;
        }
        const next = api.set({ on: true, members: api.get().members });
        paintAlert(next);
        api.checkNow();
      });
    });
  }

  if (alertChips && alertApi()) {
    alertChips.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-alert]");
      if (!btn) return;
      const api = alertApi();
      const conf = api.get();
      const pick = btn.getAttribute("data-alert");
      let list = conf.members.slice();
      if (pick === "all") list = [];
      else if (list.indexOf(pick) === -1) list.push(pick);
      else list = list.filter((id) => id !== pick);
      paintAlert(api.set({ on: conf.on, members: list }));
    });
  }

  document.addEventListener("stelnote:alert", (e) => paintAlert(e.detail));
  document.addEventListener("stelnote:lang", () => {
    paintAlert();
    if (schedPainted && lastLive) render(lastLive);
    else { renderToday(lastLive || {}); paintTzNotes(); }
    if (weekCache) renderWeek(weekCache.data);
    paintAuto();
    if (btn) btn.innerHTML = REFRESH + T("지금 새로고침");
  });
  paintAlert();
})();
