/* =========================================================
   STELNOTE (스텔 노트) — app.js
   비공식 팬 제작 노트의 모든 인터랙션
   ========================================================= */
(function () {
  "use strict";

  const DATA = window.PORTAL_DATA;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const pad = (n) => String(n).padStart(2, "0");
  const DAY = 86400000;

  // 언어 설정 (i18n.js). 사전에 없는 문구는 그대로 둔다.
  const T = (text) => {
    const i18n = window.STELNOTE && window.STELNOTE.i18n;
    return i18n && typeof i18n.t === "function" ? i18n.t(text) : text;
  };
  const langOf = () => {
    const i18n = window.STELNOTE && window.STELNOTE.i18n;
    return i18n && typeof i18n.lang === "function" ? i18n.lang() : "ko";
  };
  const nameOf = (m) => (langOf() === "ko" ? m.name : m.nameEn || m.name);

  // 생방송 상태(ON AIR) — chrome.js 가 불러온 결과를 여기에 담아 쓴다.
  let liveMap = {};
  let liveSchedules = [];
  let liveReady = false;
  let openMemberId = null;

  /* ---------------- icons ---------------- */
  const ICON = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V21h13V9.5"/>',
    cafe: '<path d="M4 8h12v5a6 6 0 0 1-12 0z"/><path d="M16 9h2.5a2.5 2.5 0 0 1 0 5H16"/><path d="M4 21h14"/>',
    youtube: '<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10.5 9.5l5 2.5-5 2.5z" fill="currentColor" stroke="none"/>',
    x: '<path d="M4 4l7 8.4L4.6 20h2.2l5.2-6.2L16.8 20H20l-7.2-8.7L19.2 4H17l-4.9 5.8L8 4z" fill="currentColor" stroke="none"/>',
    shop: '<path d="M6 8V6.5a6 6 0 0 1 12 0V8"/><path d="M4 8h16l-1.3 12.2a1 1 0 0 1-1 .8H6.3a1 1 0 0 1-1-.8z"/>',
    chzzk: '<path d="M4 6h16v9.5a2.5 2.5 0 0 1-2.5 2.5H9l-4 3v-3H4z"/><path d="M9.5 10.5h5"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="16" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/><path d="M8 14h2M14 14h2M8 17.5h2M14 17.5h2"/>',
    music: '<circle cx="7" cy="17.5" r="2.5"/><circle cx="18" cy="15.5" r="2.5"/><path d="M9.5 17.5V6.5L20.5 4v11.5"/>',
    bot: '<rect x="3.5" y="7" width="17" height="12" rx="4"/><path d="M12 3.5V7"/><circle cx="8.5" cy="13" r="1.2" fill="currentColor" stroke="none"/><circle cx="15.5" cy="13" r="1.2" fill="currentColor" stroke="none"/>',
    grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
    arrow: '<path d="M7 17 17 7"/><path d="M9 7h8v8"/>',
    cake: '<path d="M4 20h16"/><path d="M5 20v-6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v6"/><path d="M12 8.5V6"/><circle cx="12" cy="4.6" r="1.2"/>',
    gamepad: '<rect x="2.5" y="7.5" width="19" height="9" rx="4.5"/><path d="M7 10.5v3M5.5 12h3M16 11.5h.01M18 13.5h.01"/>',
    link: '<path d="M10.5 13.5a4 4 0 0 0 5.7 0l2.3-2.3a4 4 0 0 0-5.7-5.7L11.6 6.7"/><path d="M13.5 10.5a4 4 0 0 0-5.7 0l-2.3 2.3a4 4 0 0 0 5.7 5.7l1.2-1.2"/>',
    book: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5z"/><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5A1.5 1.5 0 0 0 20 18.5z"/>'
  };
  const svg = (name, cls) =>
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" class="' + (cls || "") + '" aria-hidden="true">' + (ICON[name] || ICON.link) + "</svg>";

  /* ---------------- toast ---------------- */
  let toastTimer;
  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-on"), 2000);
  }

  /* ---------------- dates (KST 기준) ---------------- */
  // 기기 시간대와 상관없이 한국 시간(Asia/Seoul)의 오늘 날짜로 계산한다.
  const KST_MS = 9 * 3600000;
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

  function kstParts() {
    try {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit"
      }).formatToParts(new Date());
      const pick = (type) => Number((parts.find((p) => p.type === type) || {}).value);
      const y = pick("year"), m = pick("month"), d = pick("day");
      if (y && m && d) return { y, m, d };
    } catch (e) { /* Intl 시간대를 못 쓰는 브라우저 */ }
    const shifted = new Date(Date.now() + KST_MS);
    return { y: shifted.getUTCFullYear(), m: shifted.getUTCMonth() + 1, d: shifted.getUTCDate() };
  }
  // KST 오늘의 0시를 기기의 로컬 날짜 객체로 (표시할 때 그대로 쓰는 값)
  function kstToday() {
    const p = kstParts();
    return new Date(p.y, p.m - 1, p.d);
  }
  // 그 날짜의 KST 0시가 실제로 몇 ms 뒤인지 (초 단위 카운트다운용)
  function kstMidnightMs(day) {
    return Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) - KST_MS;
  }
  // 당일이면 그날이 끝나는 자정까지, 아니면 그날 0시까지 남은 시간을 센다.
  function countdownTargetMs(day) {
    const dayMs = kstMidnightMs(day);
    return dayMs <= kstMidnightMs(kstToday()) ? dayMs + DAY : dayMs;
  }

  // 올해(또는 내년) 같은 월·일에 오는 날. 당일이면 오늘을 그대로 돌려준다(D-0).
  function nextOnDate(mmdd, from) {
    const [m, d] = mmdd.split("-").map(Number);
    const now = startOfDay(from || kstToday());
    let target = new Date(now.getFullYear(), m - 1, d, 0, 0, 0, 0);
    if (target.getTime() < now.getTime()) target = new Date(now.getFullYear() + 1, m - 1, d, 0, 0, 0, 0);
    return target;
  }
  const nextBirthday = (mmdd, from) => nextOnDate(mmdd, from);
  function nextAnniversary(iso, from) {
    const target = nextOnDate(iso.slice(5), from);
    target._origin = Number(iso.slice(0, 4));
    return target;
  }
  const daysUntil = (target, now) => Math.max(0, Math.round((startOfDay(target) - startOfDay(now || kstToday())) / DAY));
  const fmtDate = (d) => d.getFullYear() + ". " + pad(d.getMonth() + 1) + ". " + pad(d.getDate());
  const fmtKD = (d, withYear) => (withYear ? d.getFullYear() + "년 " : "") + (d.getMonth() + 1) + "월 " + d.getDate() + "일";
  const fmtISO = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const mdIndex = (mmdd) => Number(mmdd.slice(0, 2)) * 100 + Number(mmdd.slice(3));

  /* ---------------- 기념일 목록 ---------------- */
  // 생일(14명) + 데뷔 기념일(같은 날 데뷔한 멤버끼리 묶음) + 설립 기념일
  function anniversaryEvents() {
    const list = [];
    DATA.members.forEach((m) => {
      list.push({ kind: "birthday", md: m.birthday, members: [m], color: m.color });
    });
    const debuts = new Map();
    DATA.members.forEach((m) => {
      const md = m.debut.slice(5);
      if (!debuts.has(md)) debuts.set(md, []);
      debuts.get(md).push(m);
    });
    debuts.forEach((members, md) => {
      members.sort((a, b) => (a.debut === b.debut ? 0 : a.debut < b.debut ? -1 : 1));
      list.push({
        kind: "debut",
        md: md,
        members: members,
        color: members[0].color,
        originYear: Number(members[0].debut.slice(0, 4))
      });
    });
    const founding = (DATA.units || []).find((u) => u.id === "stellive");
    if (founding) {
      list.push({
        kind: "founding",
        md: founding.date.slice(5),
        members: [],
        color: "#cbb6ff",
        originYear: Number(founding.date.slice(0, 4)),
        label: "스텔라이브 설립 기념일"
      });
    }
    return list;
  }
  function eventLabel(ev) {
    const names = (ev.members || []).map(nameOf).join(" · ");
    if (ev.kind === "birthday") return names + " " + T("생일");
    if (ev.kind === "debut") return names + " " + T("데뷔 기념일");
    return T(ev.label);
  }
  function upcomingEvents(limit) {
    const now = kstToday();
    return anniversaryEvents()
      .map((ev) => Object.assign({}, ev, { target: nextOnDate(ev.md, now) }))
      .sort((a, b) => a.target - b.target || mdIndex(a.md) - mdIndex(b.md))
      .slice(0, limit || 5);
  }

  /* ---------------- countdown ---------------- */
  let activeTarget = null;
  const upcomingEl = $("#upcoming");

  let lastDayKey = "";

  function renderCountdown() {
    const p = kstParts();
    lastDayKey = p.y + "-" + pad(p.m) + "-" + pad(p.d);
    const sorted = upcomingEvents(6);
    const main = sorted[0];
    activeTarget = main.target;

    const mainEl = $("#ddayMain");
    mainEl.style.setProperty("--c", main.color);

    const eyebrow = main.kind === "birthday"
      ? T("다음 생일 · BIRTHDAY")
      : main.kind === "debut"
        ? T("다음 데뷔 기념일 · DEBUT ANNIVERSARY")
        : T("다음 기념일 · ANNIVERSARY");
    $("#ddayLabel").textContent = eyebrow;
    $("#ddayName").textContent = eventLabel(main);

    const y = main.target.getFullYear();
    const weekdayList = langOf() === "ja"
      ? ["日", "月", "火", "水", "木", "金", "土"]
      : langOf() === "en"
        ? ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
        : ["일", "월", "화", "수", "목", "금", "토"];
    const weekday = weekdayList[main.target.getDay()];
    const dateText = langOf() === "en"
      ? fmtDate(main.target) + " (" + weekday + ")"
      : langOf() === "ja"
        ? y + "年" + (main.target.getMonth() + 1) + "月" + main.target.getDate() + "日（" + weekday + "）"
        : fmtKD(main.target, true) + " (" + weekday + "요일)";
    const years = main.originYear ? y - main.originYear : 0;
    const ord = (n) => (n === 1 ? "1st" : n === 2 ? "2nd" : n === 3 ? "3rd" : n + "th");
    const since = years > 0
      ? (langOf() === "en"
        ? ord(years) + " anniversary · " + dateText
        : langOf() === "ja"
          ? years + "周年・" + dateText
          : years + "주년 · " + dateText)
      : dateText;
    $("#ddayDate").textContent = main.kind === "birthday" ? dateText : since;

    const d = daysUntil(main.target);
    $("#ddayPct").textContent = d === 0 ? T("오늘은 그 날!") : "D-" + d;

    upcomingEl.innerHTML = sorted.map((it, i) => {
      const dd = daysUntil(it.target);
      return (
        '<li' + (dd <= 3 ? ' class="is-soon"' : "") + ' style="--c:' + it.color + '">' +
          '<span class="rank">' + pad(i + 1) + "</span>" +
          '<span class="u-dot"></span>' +
          '<span class="u-body">' +
            '<span class="u-name">' + escapeHtml(eventLabel(it)) + "</span>" +
            '<span class="u-date">' + fmtDate(it.target) + "</span>" +
          "</span>" +
          '<span class="u-dday">' + (dd === 0 ? "TODAY" : "D-" + dd) + "</span>" +
        "</li>"
      );
    }).join("");

    renderCelebrate(p);
  }

  /* ---------------- 오늘 축하 배너 ---------------- */
  function renderCelebrate(p) {
    const box = $("#celebrate");
    const note = $("#graduateNote");
    const md = pad(p.m) + "-" + pad(p.d);
    const today = anniversaryEvents().filter((ev) => ev.md === md && (ev.originYear || 0) <= p.y);

    if (box) {
      if (!today.length) {
        box.hidden = true;
        box.innerHTML = "";
      } else {
        const descs = [];
        if (today.some((ev) => ev.kind === "birthday")) descs.push(T("오늘 생일이에요. 축하해 주세요! 🎂"));
        if (today.some((ev) => ev.kind === "debut")) descs.push(T("오늘 데뷔 기념일이에요. 함께 축하해요! ✨"));
        if (today.some((ev) => ev.kind === "founding")) descs.push(T("오늘은 스텔라이브 설립 기념일이에요. ✨"));
        box.hidden = false;
        box.style.setProperty("--c", today[0].color);
        box.innerHTML =
          '<p class="celebrate__badge">TODAY · KST</p>' +
          '<p class="celebrate__title">' + escapeHtml(today.map(eventLabel).join(" · ")) + "</p>" +
          '<p class="celebrate__desc">' + escapeHtml(descs.join(" ")) + "</p>";
      }
    }

    if (note) {
      const items = [];
      (DATA.graduates || []).forEach((g) => {
        if (g.birthday === md) items.push(nameOf(g) + " " + T("생일"));
        if (g.debut.slice(5) === md) items.push(nameOf(g) + " " + T("데뷔 기념일"));
      });
      note.hidden = !items.length;
      note.textContent = items.length ? T("졸업자") + " · " + items.join(" · ") + " 🎂" : "";
    }
  }

  /* ---------------- 한 해 달력 (1~12월 전체 보기) ---------------- */
  const yearCal = $("#yearCal");
  const yearGrid = $("#yearGrid");
  const yearToggle = $("#yearToggle");
  const yearToggleText = $("#yearToggleText");
  const YEAR_MONTHS = {
    ko: ["1월", "2월", "3월", "4월", "5월", "6월", "7월", "8월", "9월", "10월", "11월", "12월"],
    en: ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"],
    ja: ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"]
  };
  const YEAR_KIND_RANK = { birthday: 0, debut: 1, founding: 2 };

  // 12달로 나눌 생일·데뷔 기념일·기수 기념일 목록 (졸업자는 따로 표시)
  function yearRows() {
    const rows = anniversaryEvents().map((ev) => ({
      md: ev.md,
      names: (ev.members || []).map(nameOf).join(" · "),
      kind: ev.kind === "birthday" ? "생일" : ev.kind === "debut" ? "데뷔 기념일" : ev.label,
      color: ev.color,
      rank: YEAR_KIND_RANK[ev.kind] != null ? YEAR_KIND_RANK[ev.kind] : 3,
      grad: false
    }));
    rows.forEach((r) => {
      if (!r.names) { r.names = T(r.kind); r.kind = ""; r.rank = YEAR_KIND_RANK.founding; }
    });
    (DATA.graduates || []).forEach((g) => {
      rows.push({ md: g.birthday, names: nameOf(g), kind: "생일", color: g.color, rank: 0, grad: true });
      rows.push({ md: g.debut.slice(5), names: nameOf(g), kind: "데뷔 기념일", color: g.color, rank: 1, grad: true });
    });
    return rows;
  }

  function renderYearCalendar() {
    if (!yearGrid) return;
    const p = kstParts();
    const todayMd = pad(p.m) + "-" + pad(p.d);
    const lang = langOf();
    const labels = YEAR_MONTHS[lang] || YEAR_MONTHS.ko;
    const months = Array.from({ length: 12 }, () => []);
    yearRows().forEach((r) => {
      const m = Number(r.md.slice(0, 2));
      if (m >= 1 && m <= 12) months[m - 1].push(r);
    });
    yearGrid.innerHTML = months.map((list, i) => {
      list.sort((a, b) => a.md.localeCompare(b.md) || a.rank - b.rank);
      const items = list.map((r) => {
        const isToday = r.md === todayMd;
        return (
          '<li class="ycal__item' + (isToday ? " is-today" : "") + '" style="--c:' + r.color + '">' +
            '<span class="ycal__day">' + Number(r.md.slice(3)) + "</span>" +
            '<span class="ycal__body">' +
              '<span class="ycal__name">' + escapeHtml(r.names) + "</span>" +
              '<span class="ycal__tags">' +
                (r.kind ? "<em>" + escapeHtml(T(r.kind)) + "</em>" : "") +
                (r.grad ? '<span class="ycal__grad">' + escapeHtml(T("졸업")) + "</span>" : "") +
              "</span>" +
            "</span>" +
          "</li>"
        );
      }).join("");
      return (
        '<article class="ycal__month' + (i + 1 === p.m ? " is-now" : "") + '">' +
          '<header class="ycal__mhead"><b>' + labels[i] + "</b><span>" + list.length + "</span></header>" +
          '<ul class="ycal__list">' + items + "</ul>" +
        "</article>"
      );
    }).join("");
  }

  function paintYearToggle(open) {
    const soonTab = $("#soonTab");
    if (soonTab) {
      soonTab.classList.toggle("is-on", !open);
      soonTab.setAttribute("aria-selected", String(!open));
    }
    if (!yearToggle) return;
    yearToggle.classList.toggle("is-on", !!open);
    yearToggle.setAttribute("aria-expanded", String(!!open));
    yearToggle.setAttribute("aria-selected", String(!!open));
    if (yearToggleText) yearToggleText.textContent = open ? T("전체 달력 접기") : T("1~12월 전체 달력");
  }

  if (yearToggle && yearCal) {
    yearToggle.addEventListener("click", () => {
      const open = yearCal.hidden;
      if (open) renderYearCalendar();
      yearCal.hidden = !open;
      paintYearToggle(open);
      if (open) setTimeout(() => yearCal.scrollIntoView({ behavior: "smooth", block: "nearest" }), 60);
    });
  }
  const soonTab = $("#soonTab");
  if (soonTab && yearCal) {
    soonTab.addEventListener("click", () => {
      if (yearCal.hidden) return;
      yearCal.hidden = true;
      paintYearToggle(false);
    });
  }
  renderYearCalendar();
  paintYearToggle(yearCal && !yearCal.hidden);

  function tick() {
    if (!activeTarget) return;
    const now = new Date();
    const p = kstParts();
    const dayKey = p.y + "-" + pad(p.m) + "-" + pad(p.d);
    // KST 자정을 지나 날짜가 바뀌면 목록과 축하 배너·기념일 한 줄을 다시 계산한다.
    if (dayKey !== lastDayKey) { renderCountdown(); renderDdayBar(); renderSongDays(); }
    const diff = Math.max(0, countdownTargetMs(activeTarget) - now.getTime());
    const d = Math.floor(diff / DAY);
    const h = Math.floor((diff % DAY) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    setNum("#cdDays", d);
    setNum("#cdHours", pad(h));
    setNum("#cdMins", pad(m));
    setNum("#cdSecs", pad(s));
    const clock = $("#ddayClock");
    if (clock) clock.textContent = kstClock();
  }

  // 지금 한국 시간을 HH:MM:SS 로
  function kstClock() {
    try {
      return new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false
      }).format(new Date());
    } catch (e) {
      const shifted = new Date(Date.now() + KST_MS);
      return pad(shifted.getUTCHours()) + ":" + pad(shifted.getUTCMinutes()) + ":" + pad(shifted.getUTCSeconds());
    }
  }
  function setNum(sel, val) {
    const el = $(sel);
    if (!el) return;
    const str = String(val);
    if (el.textContent !== str) {
      el.textContent = str;
      el.classList.remove("tick");
      void el.offsetWidth;
      el.classList.add("tick");
    }
  }
  renderCountdown();
  tick();
  setInterval(tick, 1000);

  /* ---------------- unit bar ---------------- */
  function renderUnits() {
    const now = kstToday();
    $("#unitbar").innerHTML = DATA.units.map((u) => {
      const t = nextAnniversary(u.date, now);
      const dd = daysUntil(t, now);
      const years = t.getFullYear() - Number(u.date.slice(0, 4));
      const ord = (n) => (n === 1 ? "1st" : n === 2 ? "2nd" : n === 3 ? "3rd" : n + "th");
      return (
        '<div class="unit">' +
          '<div><div class="unit__name">' + escapeHtml(T(u.short)) + "</div>" +
          '<div class="unit__when">' + u.date.replace(/-/g, ".") + " · " + (langOf() === "en" ? ord(years) + " anniversary" : years + (langOf() === "ja" ? "周年" : "주년")) + "</div></div>" +
          '<div class="unit__dday">' + (dd === 0 ? "TODAY" : "D-" + dd) + "</div>" +
        "</div>"
      );
    }).join("");
  }
  renderUnits();

  /* ---------------- links ---------------- */
  function renderLinks() {
    const card = (l) => {
      const local = !/^https?:/i.test(l.url || "");
      const star = l.star
        ? '<span class="linkcard__star" role="presentation" data-star="' + escapeHtml(l.star) + '"' +
            ' data-star-name="' + escapeHtml(l.name) + '"' +
            ' data-star-sub="' + escapeHtml(l.desc || "") + '"' +
            ' data-star-href="' + escapeHtml(l.url) + '"' +
            ' data-star-color="' + escapeHtml(l.color || "") + '"' +
            ' data-star-type="tool" aria-hidden="true">★</span>'
        : "";
      return (
        '<a class="linkcard" style="--c:' + l.color + '" href="' + l.url + '"' +
          (local ? "" : ' target="_blank" rel="noopener"') + ">" +
          '<span class="linkcard__icon">' + svg(l.icon) + "</span>" +
          '<span class="linkcard__body">' +
            '<span class="linkcard__name">' + escapeHtml(l.name) + "</span>" +
            '<span class="linkcard__desc">' + escapeHtml(l.desc) + "</span>" +
          "</span>" +
          star +
          '<span class="linkcard__arrow">' + svg("arrow") + "</span>" +
        "</a>"
      );
    };
    $("#officialLinks").innerHTML = DATA.links.official.map(card).join("");
    $("#toolLinks").innerHTML = DATA.links.tools.map(card).join("");
    if (window.STELNOTE && window.STELNOTE.stars) window.STELNOTE.stars.paint();
  }
  renderLinks();

  /* ---------------- members ---------------- */
  const GEN_ORDER = { "1기": 1, "2기": 2, "3기": 3, "4기": 4 };
  const members = DATA.members.slice().sort((a, b) => {
    const g = (GEN_ORDER[a.gen] || 9) - (GEN_ORDER[b.gen] || 9);
    if (g) return g;
    if (a.debut !== b.debut) return a.debut < b.debut ? -1 : 1;
    return a.name.localeCompare(b.name, "ko");
  });

  const initials = (m) =>
    (m.nameEn || m.name).split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  // 공식 프로필 이미지 + (로드 실패 시) 이니셜 폴백
  function avatarInner(m) {
    return escapeHtml(initials(m)) +
      (m.img
        ? '<img src="' + escapeHtml(m.img) + '" alt="" width="480" height="480" loading="lazy" decoding="async">'
        : "");
  }
  function bindAvatarFallback(root) {
    $$("img", root).forEach((img) => {
      img.addEventListener("error", () => img.remove(), { once: true });
    });
  }

  function renderMembers(gen) {
    currentGen = gen || "all";
    const list = gen === "all" ? members : members.filter((m) => m.gen === gen);
    $("#memberGrid").innerHTML = list.map((m) => {
      const dd = daysUntil(nextBirthday(m.birthday));
      const display = nameOf(m);
      const second = langOf() === "ko" ? m.nameEn : m.name;
      return (
        '<button class="mcard' + (dd <= 3 ? " is-soon" : "") + '" type="button" style="--c:' + m.color + '" data-member="' + m.id + '" ' +
          'aria-label="' + escapeHtml(display) + " 상세 보기\">" +
          '<span class="mcard__top">' +
            '<span class="mcard__gen">' + T(m.gen) + " · " + escapeHtml(T(m.unit)) + "</span>" +
            '<span class="mcard__dday">' + (dd === 0 ? "TODAY" : "D-" + dd) + "</span>" +
          "</span>" +
          '<span class="mcard__avatarwrap"><span class="mcard__avatar" aria-hidden="true">' + avatarInner(m) + "</span>" +
            '<span class="mcard__starwrap" role="presentation" data-star="m-' + m.id + '"' +
              ' data-star-name="' + escapeHtml(display) + '"' +
              ' data-star-sub="' + escapeHtml(T(m.gen) + " · " + T(m.unit)) + '"' +
              ' data-star-href="index.html?member=' + encodeURIComponent(m.id) + '#members"' +
              ' data-star-color="' + m.color + '" data-star-type="member" aria-hidden="true">★</span>' +
          "</span>" +
          '<span class="mcard__name">' + escapeHtml(display) + "</span>" +
          '<span class="mcard__en">' + escapeHtml(second) + "</span>" +
          '<span class="mcard__meta">' + svg("cake") + " " + fmtBirthdayField(m) + "</span>" +
        "</button>"
      );
    }).join("");
    $("#memberEmpty").hidden = list.length > 0;
    bindAvatarFallback($("#memberGrid"));
    $$(".mcard").forEach((btn) => btn.addEventListener("click", () => openMember(btn.dataset.member)));
    applyLiveCards();
    if (window.STELNOTE?.stars) window.STELNOTE.stars.paint();
  }
  let currentGen = "all";
  renderMembers("all");

  $("#genFilters").addEventListener("click", (e) => {
    const btn = e.target.closest(".chip");
    if (!btn) return;
    $$(".chip", $("#genFilters")).forEach((c) => {
      c.classList.toggle("is-active", c === btn);
      c.setAttribute("aria-selected", String(c === btn));
    });
    renderMembers(btn.dataset.gen);
  });

  /* ---------------- member modal ---------------- */
  const modal = $("#modal");
  const panel = $("#modalPanel");
  let lastFocused = null;

  const THEME_LABEL = { original: "오리지널", cover: "커버", group: "단체", hype: "신나는 곡", night: "새벽 감성" };

  function openMember(id) {
    const m = DATA.members.find((x) => x.id === id);
    if (!m) return;
    lastFocused = document.activeElement;
    openMemberId = id;

    panel.style.setProperty("--c", m.color);
    $("#modalHero").style.setProperty("--c", m.color);
    $("#modalAvatar").innerHTML = avatarInner(m);
    bindAvatarFallback($("#modalAvatar"));
    renderVisuals(m);
    $("#modalBadge").textContent = T(m.gen) + " · " + T(m.unit);
    $("#modalName").textContent = nameOf(m);
    $("#modalEn").textContent = langOf() === "ko" ? m.nameEn : m.name;
    const mark = $("#modalMark");
    if (mark) {
      // 공식으로 공개된 오시마크가 있을 때만 작게 보여 준다.
      if (m.emoji) {
        mark.hidden = false;
        mark.textContent = m.emoji;
        mark.setAttribute("aria-label", nameOf(m) + " " + T("오시마크"));
      } else {
        mark.hidden = true;
        mark.textContent = "";
      }
    }
    $("#modalTag").textContent = m.tagline;
    paintModalFav(m);
    paintModalStar(m);

    const next = nextBirthday(m.birthday);
    const dd = daysUntil(next);
    const debut = new Date(m.debut + "T00:00:00");
    const days = Math.max(0, (kstMidnightMs(kstToday()) - kstMidnightMs(debut)) / DAY);
    const yearsSinceDebut = (kstToday().getFullYear() - debut.getFullYear());

    const cells = [
      ["생일", fmtBirthdayField(m), dd === 0 ? "오늘!" : "D-" + dd],
      ["데뷔일", m.debut.replace(/-/g, "."),
        langOf() === "en" ? days.toLocaleString("en-US") + " days · year " + yearsSinceDebut
          : langOf() === "ja" ? days.toLocaleString("ja-JP") + "日目・" + yearsSinceDebut + "年目"
            : days.toLocaleString("ko-KR") + "일째 · " + yearsSinceDebut + "년차"],
      ["팬네임", m.fan || "—", ""],
      ["키", m.height || "—", ""],
      ["나이", m.age || "—", ""],
      ["캐릭터 원화", m.mama || "—", m.mamaNote || ""]
    ];
    $("#modalGrid").innerHTML = cells.map(([k, v, note]) =>
      "<div><dt>" + k + "</dt><dd>" + escapeHtml(v) + (note ? "<small>" + note + "</small>" : "") + "</dd></div>"
    ).join("");

    $("#swatchChip").style.background = m.color;
    const hex = m.color.replace("#", "").toUpperCase();
    $("#swatchHex").textContent = "#" + hex;
    $("#modalSwatch").dataset.hex = m.color;
    $("#modalSwatch").setAttribute("aria-label", "상징색 #" + hex + " 복사");

    const links = [
      ["chzzk", "치지직", m.chzzk],
      ["youtube", "유튜브", m.yt],
      ["x", "X", m.x]
    ].filter((l) => l[2]);
    links.push(["home", "공식 프로필", m.profile]);
    $("#modalLinks").innerHTML = links.map(([ic, label, url]) =>
      '<a class="social" href="' + url + '" target="_blank" rel="noopener" style="--c:' + m.color + '">' +
        (ic === "youtube" ? svg("youtube") : ic === "x" ? svg("x") : ic === "chzzk" ? svg("chzzk") : svg("home")) +
        escapeHtml(label) + "</a>"
    ).join("");

    // 대표곡 바로듣기 — 뮤직 플레이어에서 이 멤버만 골라 열린다.
    const listen = $("#modalListen");
    if (listen) {
      listen.href = "https://panda-lror7l.github.io/stelnote-music/?member=" + encodeURIComponent(m.name);
      listen.setAttribute("aria-label", m.name + " " + T("대표곡 듣기"));
    }

    const mine = DATA.songs.filter((s) => s.artist.split("·").map((x) => x.trim()).includes(m.name));
    const orig = mine.filter((s) => s.themes.includes("original")).slice(0, 3);
    const cover = mine.filter((s) => !s.themes.includes("original")).slice(0, 2);
    const picks = orig.concat(cover);
    $("#modalSongs").innerHTML = picks.length
      ? picks.map((s) =>
          '<li><a class="songlink" href="https://www.youtube.com/watch?v=' + s.id + '" target="_blank" rel="noopener">' +
            '<span class="songlink__k">' + (s.themes.includes("original") ? "오리지널" : "커버") + "</span>" +
            '<span class="songlink__t">' + escapeHtml(s.title) + "</span>" +
            '<span class="songlink__go">YouTube ↗</span>' +
          "</a></li>").join("")
      : '<li><a class="songlink" href="https://www.youtube.com/@stellive_official" target="_blank" rel="noopener"><span class="songlink__t">공식 유튜브 채널에서 보기</span><span class="songlink__go">YouTube ↗</span></a></li>';

    modal.hidden = false;
    document.body.style.overflow = "hidden";
    panel.scrollTop = 0;
    panel.focus();
    renderModalLive(id);
    loadFan(id);
  }

  // 프로필 창에서도 별표로 담아 둘 수 있게
  function paintModalStar(m) {
    const btn = $("#modalStar");
    if (!btn) return;
    btn.setAttribute("data-star", "m-" + m.id);
    btn.setAttribute("data-star-name", m.name);
    btn.setAttribute("data-star-sub", T(m.gen) + " · " + T(m.unit));
    btn.setAttribute("data-star-href", "index.html?member=" + encodeURIComponent(m.id) + "#members");
    btn.setAttribute("data-star-color", m.color);
    btn.setAttribute("data-star-type", "member");
    if (window.STELNOTE && window.STELNOTE.stars) window.STELNOTE.stars.paint();
  }

  function closeModal() {
    modal.hidden = true;
    document.body.style.overflow = "";
    openMemberId = null;
    if (lastFocused && lastFocused.focus) lastFocused.focus();
  }

  /* ---------------- 프로필 창의 최애 지정 ----------------
     꾸미기 창과 같은 localStorage 값을 쓰기 때문에 어느 쪽에서 골라도 홈 스포트라이트가 같이 바뀐다. */
  function paintModalFav(m) {
    const btn = $("#modalFav");
    if (!btn) return;
    const api = window.STELNOTE && window.STELNOTE.fav;
    const on = !!(api && typeof api.get === "function" && (api.get() || {}).id === m.id);
    btn.dataset.member = m.id;
    btn.classList.toggle("is-on", on);
    btn.setAttribute("aria-pressed", String(on));
    btn.setAttribute("aria-label", (on ? T("최애에서 빼기") : T("최애로 지정")) + " — " + nameOf(m));
    btn.title = on ? T("다시 누르면 최애에서 빼요") : T("홈 위쪽에 이 멤버의 최애 카드가 떠요");
    const label = $("#modalFavLabel");
    if (label) label.textContent = on ? T("최애로 지정됨") : T("최애로 지정");
  }

  (function bindModalFav() {
    const btn = $("#modalFav");
    if (!btn) return;
    btn.addEventListener("click", () => {
      const id = btn.dataset.member;
      const api = window.STELNOTE && window.STELNOTE.fav;
      const m = DATA.members.find((x) => x.id === id);
      if (!id || !api || !m) return;
      const on = btn.getAttribute("aria-pressed") === "true";
      api.set(on ? "" : id);
      toast(on ? T("최애를 해제했어요") : nameOf(m) + " · " + T("최애로 지정했어요"));
    });
    document.addEventListener("stelnote:fav", () => {
      const m = DATA.members.find((x) => x.id === openMemberId);
      if (m) paintModalFav(m);
    });
  })();

  function fmtBirthdayField(m) {
    const mm = Number(m.birthday.slice(0, 2));
    const dd = Number(m.birthday.slice(3));
    if (langOf() === "en") return ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][mm - 1] + " " + dd;
    if (langOf() === "ja") return mm + "月" + dd + "日";
    return mm + "월 " + dd + "일";
  }

  /* ---------------- 멤버 비주얼 뷰어 ----------------
     공식 프로필의 전신 일러스트(가로 480px 이하 WebP)와 프로필 사진을
     한 자리에서 바꿔 본다. 파일은 저장소에 함께 두고 내려받을 때만 불러온다. */
  const VISUAL_DIR = "assets/img/visuals/";
  const FULL_IDS = ["yuni", "huya", "hina", "mashiro", "lize", "tabi", "shibuki", "rin", "nana", "riko", "toa", "rang", "hiyori", "mary"];
  let lastVisual = "full";

  function visualViews(m) {
    const list = [];
    if (FULL_IDS.indexOf(m.id) !== -1) {
      list.push({ key: "full", label: "공식 전신", src: VISUAL_DIR + m.id + ".webp", kind: "full" });
    }
    if (m.img) list.push({ key: "bust", label: "프로필", src: m.img, kind: "bust" });
    return list;
  }

  function visualImg(view, m) {
    const cls = view.kind === "full" ? "" : " is-bust";
    return '<img class="' + cls.trim() + '" src="' + escapeHtml(view.src) + '" alt="' +
      escapeHtml(nameOf(m) + " " + T(view.label)) + '" loading="eager" decoding="async">';
  }

  function renderVisuals(m) {
    const box = $("#modalViewer");
    if (!box) return;
    const views = visualViews(m);
    if (!views.length) { box.hidden = true; box.innerHTML = ""; return; }
    // 예전에 고른 보기(타이틀 로고 등)가 없어졌으면 첫 보기로 돌아간다.
    const pick = views.some((v) => v.key === lastVisual) ? lastVisual : views[0].key;
    lastVisual = pick;
    const view = views.find((v) => v.key === pick) || views[0];
    box.hidden = false;
    box.style.setProperty("--c", m.color);
    box.innerHTML =
      '<div class="mview__stage">' + visualImg(view, m) + "</div>" +
      (views.length > 1
        ? '<div class="mview__tabs" role="tablist" aria-label="' + T("비주얼 보기") + '">' +
            views.map((v) =>
              '<button class="mview__tab' + (v.key === view.key ? " is-on" : "") + '" type="button" role="tab" aria-selected="' +
                (v.key === view.key) + '" data-mview="' + v.key + '">' + T(v.label) + "</button>"
            ).join("") +
          "</div>"
        : "") +
      '<p class="mview__src">' + T("스텔라이브 공식 프로필 이미지를 비영리 팬 목적으로 인용했어요.") + "</p>";
  }

  const viewerBox = $("#modalViewer");
  if (viewerBox) {
    viewerBox.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-mview]");
      if (!btn || !openMemberId) return;
      const m = DATA.members.find((x) => x.id === openMemberId);
      if (!m) return;
      lastVisual = btn.getAttribute("data-mview");
      renderVisuals(m);
    });
  }

  /* ---------------- live (ON AIR) ---------------- */
  const fmtViewers = (n) => (Number(n) || 0).toLocaleString("ko-KR");

  function applyLiveCards() {
    $$(".mcard").forEach((btn) => {
      const id = btn.dataset.member;
      const info = liveMap[id];
      const m = DATA.members.find((x) => x.id === id);
      const avatar = $(".mcard__avatarwrap", btn) || $(".mcard__avatar", btn);
      const old = $(".mcard__live", btn);
      btn.classList.toggle("is-live", !!info);
      if (info && avatar && !old) {
        const tag = document.createElement("span");
        tag.className = "mcard__live";
        tag.innerHTML = '<span class="dot" aria-hidden="true"></span>ON AIR';
        tag.title = "지금 생방송 중 · 시청자 " + fmtViewers(info.viewers) + "명";
        avatar.appendChild(tag);
      } else if (!info && old) {
        old.remove();
      }
      if (m) {
        btn.setAttribute("aria-label", nameOf(m) + " 상세 보기" + (info ? " · " + T("지금 생방송 중") : ""));
      }
    });
  }

  function renderModalLive(id) {
    const box = $("#modalLive");
    if (!box) return;
    const info = liveMap[id];
    if (!info) {
      box.hidden = true;
      box.innerHTML = "";
      return;
    }
    const liveApi = (window.STELNOTE && window.STELNOTE.liveUptime) || null;
    const up = liveApi ? liveApi.of(id) : null;
    box.hidden = false;
    box.innerHTML =
      '<p class="modal__live-top"><span class="live-dot" aria-hidden="true"></span>ON AIR · 시청자 ' +
        fmtViewers(info.viewers) + "명" +
        (up != null ? ' · <span class="modal__live-up" data-up="' + escapeHtml(id) + '" data-up-long="1">' + escapeHtml(liveApi.label(up, true)) + "</span>" : "") +
        "</p>" +
      '<p class="modal__live-title">' + escapeHtml(info.title) + "</p>" +
      (info.category ? '<p class="modal__live-cat">' + escapeHtml(info.category) + "</p>" : "") +
      '<a class="btn btn--primary btn--sm modal__live-btn" href="' + escapeHtml(info.url || "https://chzzk.naver.com/") +
        '" target="_blank" rel="noopener">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h16v9.5a2.5 2.5 0 0 1-2.5 2.5H9l-4 3v-3H4z"/><path d="M9.5 10.5h5"/></svg>' +
        "치지직 바로보기</a>";
  }

  let appliedLive = null;
  function applyLiveData(data) {
    if (appliedLive === data) return;
    appliedLive = data;
    const next = {};
    ((data && data.live) || []).forEach((x) => {
      if (x && x.id) next[x.id] = x;
    });
    liveMap = next;
    liveSchedules = Array.isArray(data && data.schedules) ? data.schedules : [];
    liveReady = true;
    applyLiveCards();
    if (openMemberId) renderModalLive(openMemberId);
    renderSpotlight();
  }

  // 열어 둔 프로필 창의 경과 시간도 20초마다 다시 적는다.
  setInterval(() => {
    if (!openMemberId) return;
    const el = $("#modalLive [data-up]");
    const api = window.STELNOTE && window.STELNOTE.liveUptime;
    if (!el || !api) return;
    const ms = api.of(el.getAttribute("data-up"));
    if (ms != null) el.textContent = api.label(ms, true);
  }, 20000);

  document.addEventListener("stelnote:live", (e) => applyLiveData(e.detail));
  if (window.STELNOTE && window.STELNOTE.loadLive) {
    window.STELNOTE.loadLive().then(applyLiveData);
  }

  /* ---------------- 최애 스포트라이트 ----------------
     꾸미기에서 고른 최애(localStorage 'stellive-portal-fav')를 홈 위쪽 카드로 보여 준다.
     최애를 고르지 않았으면 카드는 숨기고 한 줄 안내만 남긴다. */
  const spotSec = $("#spotlight");
  const spotCard = $("#spotCard");
  const spotInvite = $("#spotInvite");

  function favMember() {
    const api = window.STELNOTE && window.STELNOTE.fav;
    const v = api && typeof api.get === "function" ? api.get() : null;
    if (!v || !v.id) return null;
    return DATA.members.find((x) => x.id === v.id) ||
      (DATA.founder && DATA.founder.id === v.id ? DATA.founder : null);
  }

  // 서버가 주는 일정 시각은 오프셋 없는 KST 표기라 직접 계산한다.
  function kstStamp(stamp) {
    const m = /^([0-9]{4})-([0-9]{2})-([0-9]{2})[ T]([0-9]{2}):([0-9]{2})(?::([0-9]{2}))?/.exec(String(stamp || ""));
    if (!m) return NaN;
    return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]) - 9, Number(m[5]), Number(m[6] || 0));
  }

  const MONTH_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const WEEK_SHORT = {
    ko: ["일", "월", "화", "수", "목", "금", "토"],
    en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    ja: ["日", "月", "火", "水", "木", "金", "土"]
  };
  function spotDate(d) {
    if (langOf() === "en") return MONTH_EN[d.getMonth()] + " " + d.getDate();
    if (langOf() === "ja") return (d.getMonth() + 1) + "月" + d.getDate() + "日";
    return (d.getMonth() + 1) + "월 " + d.getDate() + "일";
  }
  // 오늘이면 "오늘 20:00", 내일이면 "내일 20:00", 그 뒤면 "12월 6일 (토) 20:00"
  function spotWhen(stamp) {
    const ms = kstStamp(stamp);
    if (!isFinite(ms)) return "";
    const [y, mo, d, hh, mm] = [Number(stamp.slice(0, 4)), Number(stamp.slice(5, 7)), Number(stamp.slice(8, 10)), stamp.slice(11, 13), stamp.slice(14, 16)];
    const p = kstParts();
    const diff = Math.round((Date.UTC(y, mo - 1, d) - Date.UTC(p.y, p.m - 1, p.d)) / DAY);
    const time = hh + ":" + mm;
    if (diff === 0) return T("오늘") + " " + time;
    if (diff === 1) return T("내일") + " " + time;
    const week = WEEK_SHORT[langOf()] ? WEEK_SHORT[langOf()] : WEEK_SHORT.ko;
    const day = new Date(y, mo - 1, d).getDay();
    if (langOf() === "en") return MONTH_EN[mo - 1] + " " + d + " (" + week[day] + ") " + time;
    if (langOf() === "ja") return mo + "月" + d + "日（" + week[day] + "）" + time;
    return mo + "월 " + d + "일 (" + week[day] + ") " + time;
  }
  function nextFavSchedule(id) {
    const now = Date.now();
    const rows = liveSchedules
      .filter((r) => r && r.memberId === id && kstStamp(r.start) > now)
      .sort((a, b) => kstStamp(a.start) - kstStamp(b.start));
    return rows[0] || null;
  }
  // 생일과 데뷔 기념일 중 가까운 쪽. 설립자처럼 둘 다 없으면 null.
  function favDday(m) {
    const list = [];
    if (m.birthday) list.push({ label: "다음 생일", md: m.birthday, target: nextOnDate(m.birthday) });
    if (m.debut) list.push({ label: "다음 데뷔 기념일", md: m.debut.slice(5), target: nextOnDate(m.debut.slice(5)) });
    if (!list.length) return null;
    list.sort((a, b) => a.target - b.target);
    const pick = list[0];
    return { label: pick.label, dd: daysUntil(pick.target), date: pick.target };
  }

  function renderSpotlight() {
    if (!spotSec || !spotCard) return;
    const m = favMember();
    if (!m) {
      spotSec.hidden = true;
      spotCard.innerHTML = "";
      if (spotInvite) spotInvite.hidden = false;
      return;
    }
    spotSec.hidden = false;
    if (spotInvite) spotInvite.hidden = true;

    const ko = langOf() === "ko";
    const display = nameOf(m);
    const second = ko ? m.nameEn : m.name;
    const tagline = m.tagline || "";
    const full = FULL_IDS.indexOf(m.id) !== -1 ? VISUAL_DIR + m.id + ".webp" : "";
    const art = full
      ? '<img class="spot__img" src="' + escapeHtml(full) + '" alt="' + escapeHtml(display + " " + T("공식 전신")) + '" loading="lazy" decoding="async">'
      : m.img
        ? '<img class="spot__img is-bust" src="' + escapeHtml(m.img) + '" alt="' + escapeHtml(display + " " + T("프로필")) + '" loading="lazy" decoding="async">'
        : '<span class="spot__initial" aria-hidden="true">' + escapeHtml(initials(m)) + "</span>";

    // 지금 방송 중이면 경과 시간, 아니면 다음 확정 방송
    const live = liveMap[m.id];
    const liveApi = window.STELNOTE && window.STELNOTE.liveUptime;
    const up = live && liveApi ? liveApi.of(m.id) : null;
    let status = "";
    if (live) {
      const viewers = Number(live.viewers) || 0;
      const watch = ko
        ? "시청자 " + viewers.toLocaleString("ko-KR") + "명"
        : langOf() === "ja"
          ? "視聴者" + viewers.toLocaleString("ja-JP") + "人"
          : viewers.toLocaleString("en-US") + " watching";
      status =
        '<a class="spot__pill spot__pill--live is-on" href="' + escapeHtml(live.url || "https://chzzk.naver.com/") + '" target="_blank" rel="noopener">' +
          '<span class="spot__pill-k"><i class="spot__live-dot" aria-hidden="true"></i>ON AIR</span>' +
          '<span class="spot__pill-v"><b class="js-spot-up">' + escapeHtml(up != null && liveApi ? liveApi.label(up, false) : T("방송 중")) + "</b> · " + escapeHtml(watch) + "</span>" +
        "</a>";
    } else {
      const next = nextFavSchedule(m.id);
      if (!liveReady) {
        status =
          '<span class="spot__pill spot__pill--none">' +
            '<span class="spot__pill-k">' + T("방송") + "</span>" +
            '<span class="spot__pill-v">' + T("일정을 확인하는 중…") + "</span>" +
          "</span>";
      } else if (next) {
        status =
          '<a class="spot__pill spot__pill--next" href="' + escapeHtml(next.url || "live.html#schedule") + '" target="_blank" rel="noopener">' +
            '<span class="spot__pill-k">' + T("다음 방송") + "</span>" +
            '<span class="spot__pill-v"><b>' + escapeHtml(spotWhen(next.start)) + "</b> · " + escapeHtml(next.title || "") + "</span>" +
          "</a>";
      } else {
        status =
          '<span class="spot__pill spot__pill--none">' +
            '<span class="spot__pill-k">' + T("방송") + "</span>" +
            '<span class="spot__pill-v">' + T(appliedLive?.ok === false ? "일정 정보를 확인하지 못했어요." : "아직 잡힌 일정이 없어요") + "</span>" +
          "</span>";
      }
    }

    const dday = favDday(m);
    const ddayHtml = dday
      ? '<span class="spot__pill spot__pill--dday">' +
          '<span class="spot__pill-k">' + T(dday.label) + "</span>" +
          '<span class="spot__pill-v"><b class="spot__dd">' + (dday.dd === 0 ? "TODAY" : "D-" + dday.dd) + "</b> · " +
            escapeHtml(spotDate(dday.date)) + "</span>" +
        "</span>"
      : "";

    // 프로필 창은 14명 멤버에게만 있다. 설립자는 치지직 채널로 바로 간다.
    const profile = DATA.members.indexOf(m) !== -1
      ? '<button class="btn btn--primary btn--sm" type="button" data-spot="profile">' + T("프로필 열기") + "</button>"
      : m.chzzk
        ? '<a class="btn btn--primary btn--sm" href="' + escapeHtml(m.chzzk) + '" target="_blank" rel="noopener">' + T("치지직 채널") + "</a>"
        : "";
    const music = m.name && DATA.songs.some((s) => s.artist.split("·").map((x) => x.trim()).indexOf(m.name) !== -1)
      ? '<a class="btn btn--ghost btn--sm" href="https://panda-lror7l.github.io/stelnote-music/?member=' + encodeURIComponent(m.name) + '" target="_blank" rel="noopener">🎧 ' + T("대표곡 듣기") + "</a>"
      : "";

    spotCard.style.setProperty("--c", m.color);
    spotCard.innerHTML =
      '<span class="spot__glow" aria-hidden="true"></span>' +
      '<div class="spot__art">' +
        '<span class="spot__halo" aria-hidden="true"></span>' +
        art +
      "</div>" +
      '<div class="spot__main">' +
        '<p class="spot__eyebrow">' + T("내 최애 스포트라이트") + "</p>" +
        '<h2 class="spot__name">' + escapeHtml(display) + "</h2>" +
        '<p class="spot__en">' + escapeHtml(second || "") + (m.gen ? ' <span class="spot__gen">' + escapeHtml(T(m.gen) + (m.unit ? " · " + T(m.unit) : "")) + "</span>" : "") + "</p>" +
        (tagline ? '<p class="spot__tag">' + escapeHtml(tagline) + "</p>" : "") +
        '<div class="spot__pills' + (ddayHtml ? "" : " is-one") + '">' + status + ddayHtml + "</div>" +
        '<div class="spot__actions">' + profile + music +
          '<button class="spot__change" type="button" data-spot="change" data-fav-open>' + T("최애 바꾸기") + "</button>" +
        "</div>" +
      "</div>";
    bindAvatarFallback(spotCard);
  }

  if (spotCard) {
    spotCard.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-spot]");
      if (!btn) return;
      const act = btn.getAttribute("data-spot");
      const m = favMember();
      if (act === "change") {
        const api = window.STELNOTE && window.STELNOTE.fav;
        if (api && typeof api.open === "function") api.open();
        return;
      }
      if (act === "profile" && m && DATA.members.indexOf(m) !== -1) {
        openMember(m.id);
      }
    });
  }
  if (spotSec) {
    const inviteBtn = $("#spotInviteBtn");
    if (inviteBtn) {
      inviteBtn.addEventListener("click", () => {
        const api = window.STELNOTE && window.STELNOTE.fav;
        if (api && typeof api.open === "function") api.open();
      });
    }
  }
  renderSpotlight();

  // 최애를 바꾸면 카드를 다시 그리고, 방송 중이면 경과 시간을 20초마다 갱신한다.
  document.addEventListener("stelnote:fav", () => renderSpotlight());
  setInterval(() => {
    if (!spotSec || spotSec.hidden) return;
    const m = favMember();
    const api = window.STELNOTE && window.STELNOTE.liveUptime;
    const el = $(".js-spot-up", spotCard);
    if (!m || !api || !el || !liveMap[m.id]) return;
    const ms = api.of(m.id);
    if (ms != null) el.textContent = api.label(ms, false);
  }, 20000);

  /* ---------------- 홈 맨 위 오리지널 곡 기념일 배너 ----------------
     발매일이 오늘(KST)과 같은 날인 오리지널 곡을 맨 위에 한 줄로 띄운다.
     발매한 해는 세지 않고 1주년부터 보여 주며, 같은 날 곡이 여럿이면 한 줄씩 늘어난다.
     누르면 미니 플레이어에서 그 곡이 바로 시작하고, 플레이어를 못 쓰면 유튜브로 넘어간다. */
  const songDays = $("#songDays");
  const ORD_EN = { 1: "1st", 2: "2nd", 3: "3rd" };

  // 곡의 아티스트 표기를 지금 언어의 멤버 이름으로 바꾼다(모르는 이름은 그대로).
  function artistLabel(name) {
    const pool = (DATA.members || [])
      .concat(DATA.founder ? [DATA.founder] : [])
      .concat(DATA.graduates || []);
    return String(name || "").split("·").map((part) => {
      const key = part.trim();
      const m = pool.find((x) => x.name === key || x.short === key);
      return m ? nameOf(m) : key;
    }).filter(Boolean).join(" · ");
  }

  function songAnniversary(s, years) {
    const artist = artistLabel(s.artist);
    const song = "〈" + s.title + "〉";
    if (langOf() === "en") {
      return { artist: artist, song: song, num: (ORD_EN[years] || years + "th") + " anniversary", play: "Play" };
    }
    if (langOf() === "ja") return { artist: artist, song: song, num: years + "周年", play: "再生" };
    return { artist: artist, song: song, num: years + "주년", play: "듣기" };
  }

  function renderSongDays() {
    if (!songDays) return;
    const p = kstParts();
    const md = pad(p.m) + "-" + pad(p.d);
    const list = (DATA.songs || []).filter((s) => {
      if (!s || !s.id || !s.releaseDate) return false;
      if ((s.themes || []).indexOf("original") === -1) return false;
      if (String(s.releaseDate).slice(5) !== md) return false;
      return p.y - Number(String(s.releaseDate).slice(0, 4)) >= 1;
    });

    if (!list.length) {
      songDays.hidden = true;
      songDays.innerHTML = "";
      return;
    }

    songDays.innerHTML = list.map((s) => {
      const years = p.y - Number(String(s.releaseDate).slice(0, 4));
      const t = songAnniversary(s, years);
      const url = "https://www.youtube.com/watch?v=" + s.id;
      const say = t.artist + " " + t.song + " " + t.num + " · " + t.play;
      return '<a class="songday" href="' + url + '" data-song="' + escapeHtml(s.id) + '" target="_blank" rel="noopener"' +
        ' aria-label="' + escapeHtml(say) + '" title="' + escapeHtml(say) + '">' +
        '<span class="songday__ico" aria-hidden="true">🎵</span>' +
        '<span class="songday__who">' + escapeHtml(t.artist) + "</span>" +
        '<span class="songday__song">' + escapeHtml(t.song) + "</span>" +
        '<span class="songday__num">' + escapeHtml(t.num) + "</span>" +
        '<span class="songday__date">' + s.releaseDate.replace(/-/g, ".") + "</span>" +
        '<span class="songday__play" aria-hidden="true">▶ ' + escapeHtml(t.play) + "</span>" +
        "</a>";
    }).join("");
    songDays.hidden = false;
  }

  if (songDays) {
    songDays.addEventListener("click", (ev) => {
      const a = ev.target.closest(".songday");
      if (!a) return;
      const api = playerApi();
      if (!api) return; // 플레이어가 없으면 유튜브 링크 그대로
      ev.preventDefault();
      api.play(a.getAttribute("data-song"));
    });
  }
  document.addEventListener("stelnote:lang", renderSongDays);
  renderSongDays();

  /* ---------------- 홈 맨 위 최애 기념일 한 줄 ----------------
     고른 최애의 다음 생일·데뷔 기념일까지 남은 날을 맨 위에 얇게 한 줄로 보여 준다.
     누르면 그 멤버 프로필이 열리고, 닫으면 이 브라우저가 기억한다(꾸미기에서 다시 켬). */
  const ddayBar = $("#ddayBar");
  const ddayBarGo = $("#ddayBarGo");

  function ddayBarOn() {
    const api = window.STELNOTE && window.STELNOTE.ddayBar;
    return api && typeof api.get === "function" ? api.get() : true;
  }

  function renderDdayBar() {
    if (!ddayBar) return;
    const m = favMember();
    const d = m ? favDday(m) : null;
    if (!m || !d || !ddayBarOn()) {
      ddayBar.hidden = true;
      return;
    }
    const lang = langOf();
    const isBirthday = String(d.label || "").indexOf("생일") !== -1;
    const today = d.dd === 0;
    const who = nameOf(m);
    const label = isBirthday
      ? (lang === "en" ? "birthday" : lang === "ja" ? "誕生日" : "생일")
      : (lang === "en" ? "debut anniversary" : lang === "ja" ? "デビュー記念日" : "데뷔 기념일");
    const tail = lang === "en" ? "" : lang === "ja" ? "まで" : "까지";
    const num = today
      ? (lang === "en" ? "Today!" : lang === "ja" ? "今日！" : "오늘!")
      : "D-" + d.dd;
    ddayBar.style.removeProperty("--c");
    ddayBar.classList.toggle("is-today", today);
    const ico = $("#ddayBarIco");
    if (ico) ico.textContent = today ? "🎉" : isBirthday ? "🎂" : "✨";
    $("#ddayBarWho").textContent = who;
    $("#ddayBarWhat").textContent = label + tail;
    $("#ddayBarNum").textContent = num;
    $("#ddayBarDate").textContent = spotDate(d.date);
    ddayBar.hidden = false;
    if (ddayBarClose) ddayBarClose.setAttribute("aria-label", T("기념일 배너 닫기"));
    if (ddayBarGo) {
      const say = lang === "en"
        ? who + " · " + label + (today ? " today" : " in " + d.dd + " days") + " · open profile"
        : lang === "ja"
          ? who + " " + label + "まで " + (today ? "今日" : "D-" + d.dd) + " · プロフィールを開く"
          : who + " " + label + tail + " " + num + " · 프로필 보기";
      ddayBarGo.setAttribute("aria-label", say);
      ddayBarGo.title = say;
    }
  }

  if (ddayBarGo) {
    ddayBarGo.addEventListener("click", () => {
      const m = favMember();
      if (!m) return;
      if (DATA.members.indexOf(m) !== -1) openMember(m.id);
      else if (m.chzzk) window.open(m.chzzk, "_blank", "noopener");
    });
  }
  const ddayBarClose = $("#ddayBarClose");
  if (ddayBarClose) {
    ddayBarClose.addEventListener("click", () => {
      const api = window.STELNOTE && window.STELNOTE.ddayBar;
      if (api && typeof api.set === "function") api.set(false);
      toast(T("기념일 배너를 껐어요. 꾸미기에서 다시 켤 수 있어요."));
    });
  }
  document.addEventListener("stelnote:fav", renderDdayBar);
  document.addEventListener("stelnote:ddaybar", renderDdayBar);
  renderDdayBar();

  /* ---------------- 홈 맨 위 크리스마스 콘서트 배너 ----------------
     2026-12-20 19:00 KST 공연 시작까지 남은 시간을 1초마다 다시 센다.
     당일 19시 전에는 '오늘 19:00', 시작 뒤에는 'LIVE 진행 중!'으로 바뀌고,
     공연이 끝나는 22시(KST)가 지나면 스스로 숨는다. 닫기 버튼은 이 브라우저가 기억한다. */
  const xmasBanner = $("#xmasBanner");
  const xmasCount = $("#xmasCount");
  const xmasClose = $("#xmasClose");
  const XMAS_KEY = "stellive-portal-xmas-2026";
  const XMAS_START = Date.UTC(2026, 11, 20, 19, 0, 0) - KST_MS;
  const XMAS_END = Date.UTC(2026, 11, 20, 22, 0, 0) - KST_MS;
  let xmasTimer = 0;

  const kstDayNum = (ms) => Math.floor((ms + KST_MS) / DAY);

  function xmasClosed() {
    try { return localStorage.getItem(XMAS_KEY) === "off"; } catch (e) { return false; }
  }

  function stopXmasTimer() {
    if (xmasTimer) { clearInterval(xmasTimer); xmasTimer = 0; }
  }

  function renderXmasBanner() {
    if (!xmasBanner || !xmasCount) return;
    const now = Date.now();
    if (now >= XMAS_END || xmasClosed()) {
      xmasBanner.hidden = true;
      stopXmasTimer();
      return;
    }
    const live = now >= XMAS_START;
    xmasBanner.classList.toggle("is-live", live);
    if (live) {
      xmasCount.textContent = T("LIVE 진행 중!");
    } else if (kstDayNum(now) === kstDayNum(XMAS_START)) {
      xmasCount.textContent = T("오늘 19:00");
    } else {
      const left = Math.max(0, Math.floor((XMAS_START - now) / 1000));
      const clock = pad(Math.floor(left / 3600)) + ":" + pad(Math.floor((left % 3600) / 60)) + ":" + pad(left % 60);
      xmasCount.textContent = "D-" + (kstDayNum(XMAS_START) - kstDayNum(now)) + " · " + clock + " " + T("남음");
    }
    xmasBanner.hidden = false;
    if (xmasClose) xmasClose.setAttribute("aria-label", T("콘서트 배너 닫기"));
  }

  if (xmasBanner) {
    renderXmasBanner();
    if (!xmasBanner.hidden) xmasTimer = setInterval(renderXmasBanner, 1000);
    document.addEventListener("stelnote:lang", renderXmasBanner);
  }
  if (xmasClose && xmasBanner) {
    xmasClose.addEventListener("click", () => {
      try { localStorage.setItem(XMAS_KEY, "off"); } catch (e) {}
      xmasBanner.hidden = true;
      stopXmasTimer();
      toast(T("콘서트 배너를 닫았어요."));
    });
  }

  /* ---------------- 홈 상단 크리스마스 눈 · 트리 효과 ----------------
     12월 19일 0시부터 25일이 끝나는 밤까지(KST) 홈 첫 화면에만 조명 줄과
     작은 트리 두 그루, 은은한 눈송이를 띄운다. 전구 점들은 여기서 한 번만 만든다. */
  const XMAS_FX_START = Date.UTC(2026, 11, 19, 0, 0, 0) - KST_MS;
  const XMAS_FX_END = Date.UTC(2026, 11, 26, 0, 0, 0) - KST_MS;
  const xmasLights = $("#xmasLights");
  let xmasLightsBuilt = false;

  function buildXmasLights() {
    if (!xmasLights || xmasLightsBuilt) return;
    xmasLightsBuilt = true;
    const ns = "http://www.w3.org/2000/svg";
    const wire = document.createElementNS(ns, "svg");
    wire.setAttribute("viewBox", "0 0 1000 100");
    wire.setAttribute("preserveAspectRatio", "none");
    wire.setAttribute("aria-hidden", "true");
    wire.setAttribute("focusable", "false");
    wire.innerHTML = '<path d="M0 6 Q125 86 250 12 Q375 86 500 12 Q625 86 750 12 Q875 86 1000 6" fill="none" stroke="currentColor" stroke-width="1.4" vector-effect="non-scaling-stroke"/>';
    xmasLights.appendChild(wire);
    const swags = [
      [0, 6, 125, 86, 250, 12],
      [250, 12, 375, 86, 500, 12],
      [500, 12, 625, 86, 750, 12],
      [750, 12, 875, 86, 1000, 6]
    ];
    const colors = ["--xl-gold", "--xl-rose", "--xl-ice", "--xl-mint"];
    let n = 0;
    swags.forEach(([x0, y0, cx, cy, x1, y1]) => {
      [0.2, 0.4, 0.6, 0.8].forEach((t) => {
        const u = 1 - t;
        const x = u * u * x0 + 2 * u * t * cx + t * t * x1;
        const y = u * u * y0 + 2 * u * t * cy + t * t * y1;
        const dot = document.createElement("i");
        dot.className = "xmasfx__bulb";
        dot.style.left = (x / 10).toFixed(2) + "%";
        dot.style.top = (y + 5).toFixed(2) + "%";
        dot.style.setProperty("--c", "var(" + colors[n % colors.length] + ")");
        dot.style.setProperty("--d", "-" + ((n * 0.37) % 2.9).toFixed(2) + "s");
        xmasLights.appendChild(dot);
        n++;
      });
    });
  }

  function paintXmasFx() {
    if (!xmasLights) return;
    const now = Date.now();
    const on = now >= XMAS_FX_START && now < XMAS_FX_END;
    document.documentElement.classList.toggle("is-xmas", on);
    if (on) buildXmasLights();
  }
  paintXmasFx();
  if (xmasLights) {
    document.addEventListener("visibilitychange", paintXmasFx);
    setInterval(paintXmasFx, 60000);
  }

  /* ---------------- 내 팔로우 · 구독 기록 (치지직 로그인) ---------------- */
  const FOLLOW_API = "https://stelnote-auth.stelnote.workers.dev/api/follow-status";
  const fanCache = new Map(); // memberId -> { loading } | { data } | { error }
  const fanBox = $("#modalFan");

  function currentChzzkUser() {
    const api = window.STELNOTE;
    if (!api || typeof api.getUser !== "function") return null;
    try { return api.getUser(); } catch (e) { return null; }
  }
  function chzzkLoginHref() {
    const api = window.STELNOTE;
    const href = api && typeof api.loginHref === "function" ? api.loginHref() : "";
    return href || "https://stelnote-auth.stelnote.workers.dev/auth/login?returnTo=" +
      encodeURIComponent(location.origin + location.pathname);
  }
  function memberChannelId(m) {
    const raw = String(m.chzzk || "").split("?")[0].replace(/\/+$/, "");
    const tail = raw.slice(raw.lastIndexOf("/") + 1);
    return /^[0-9a-f]{32}$/.test(tail) ? tail : "";
  }
  // 세션의 userToken 을 Bearer 로 보낸다. 서버는 이 토큰의 주인으로만 조회한다.
  function followAuthHeaders() {
    const api = window.STELNOTE;
    try { return api && typeof api.authHeaders === "function" ? api.authHeaders() : {}; } catch (e) { return {}; }
  }
  // 구버전 세션·만료 토큰이면 안내하고 세션을 정리한다.
  function fanNeedRelogin() {
    fanCache.clear();
    const api = window.STELNOTE;
    if (api && typeof api.relogin === "function") api.relogin("보안 업데이트로 다시 로그인해 주세요.");
  }
  const fanDate = (d) => String(d || "").replace(/-/g, ".");

  // 팔로우 기념일 — 100일 단위 · 1주년(365일) · 2주년(730일)… 중 가장 가까운 날
  const annivLabel = (n) => (n >= 365 && n % 365 === 0 ? n / 365 + "주년" : n.toLocaleString("ko-KR") + "일");
  function followAnniv(following) {
    if (!following) return null;
    const raw = following.days;
    const days = typeof raw === "number" && isFinite(raw) ? Math.max(0, Math.floor(raw)) : null;
    if (days === null) return null;
    const base = Math.max(days, 1);
    const next = Math.min(Math.ceil(base / 100) * 100, Math.ceil(base / 365) * 365);
    const label = annivLabel(next);
    if (next === days) return { text: "🎉 오늘 팔로우 " + label + "!", today: true };
    return { text: "다음 기념일 · " + label + "까지 D-" + (next - days).toLocaleString("ko-KR"), today: false };
  }

  function paintFan(m, state) {
    if (!fanBox) return;
    fanBox.hidden = false;
    const user = currentChzzkUser();

    if (!user || !user.channelId) {
      fanBox.className = "modal__fan is-guest";
      fanBox.innerHTML =
        '<p class="fanbox__head"><span class="fanbox__dot" aria-hidden="true"></span>내 치지직 기록</p>' +
        '<p class="fanbox__desc">치지직으로 로그인하면 <b>' + escapeHtml(m.name) + '</b>를 팔로우한 날과 구독 개월 수를 여기서 볼 수 있어요.</p>' +
        '<a class="btn btn--ghost btn--sm fanbox__btn" href="' + escapeHtml(chzzkLoginHref()) + '" rel="nofollow">치지직 로그인</a>';
      return;
    }

    fanBox.className = "modal__fan";
    const head =
      '<p class="fanbox__head"><span class="fanbox__dot" aria-hidden="true"></span>내 치지직 기록' +
        '<span class="fanbox__nick">' + escapeHtml(user.nickname) + ' 님</span></p>';

    if (!state || state.loading) {
      fanBox.innerHTML = head + '<p class="fanbox__desc fanbox__desc--loading">팔로우 · 구독 기록을 불러오는 중…</p>';
      return;
    }

    if (state.error) {
      fanBox.innerHTML = head +
        '<p class="fanbox__desc">지금은 기록을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p>' +
        '<button class="btn btn--ghost btn--sm fanbox__btn" type="button" data-fan-retry>다시 시도</button>';
      return;
    }

    const d = state.data || {};
    const followCell = d.following
      ? '<b>' + fanDate(d.following.date) + '</b>부터' +
        (typeof d.following.days === "number"
          ? ' <span class="fanbox__dday">D+' + d.following.days.toLocaleString("ko-KR") + '</span>'
          : "")
      : '아직 팔로우하지 않았어요';
    const sub = d.subscription;
    const anniv = followAnniv(d.following);
    const subCell = sub
      ? '<b>' + Number(sub.months || 0) + '개월</b>' +
        (sub.tierName ? ' · ' + escapeHtml(sub.tierName) : sub.tier ? ' · 티어 ' + sub.tier : "")
      : '구독 중이 아니에요';

    fanBox.innerHTML = head +
      '<dl class="fanbox__rows">' +
        '<div class="fanbox__row"><dt>팔로우</dt><dd' + (d.following ? ' class="fanbox__on"' : '') + '>' + followCell + '</dd></div>' +
        '<div class="fanbox__row"><dt>구독</dt><dd' + (sub ? ' class="fanbox__on"' : '') + '>' + subCell + '</dd></div>' +
      '</dl>' +
      (anniv ? '<p class="fanbox__anniv"' + (anniv.today ? ' data-today="1"' : '') + '>' + escapeHtml(anniv.text) + '</p>' : '') +
      (d.following ? "" : '<a class="fanbox__go" href="' + escapeHtml(m.chzzk || "https://chzzk.naver.com/") + '" target="_blank" rel="noopener">치지직에서 팔로우하러 가기 ↗</a>');
  }

  function loadFan(id, refresh) {
    if (!fanBox) return;
    const m = DATA.members.find((x) => x.id === id);
    if (!m) { fanBox.hidden = true; return; }
    const user = currentChzzkUser();
    if (!user || !user.channelId) { paintFan(m, null); return; }

    const cached = fanCache.get(id);
    if (cached && !refresh) { paintFan(m, cached); return; }

    const cid = memberChannelId(m);
    if (!cid) { paintFan(m, { error: true }); return; }

    paintFan(m, { loading: true });
    const url = FOLLOW_API + "?channelId=" + encodeURIComponent(cid);
    fetch(url, { cache: "no-store", headers: followAuthHeaders() })
      .then((res) => res.json().then((body) => ({ ok: res.ok, status: res.status, body: body })).catch(() => ({ ok: false, status: res.status, body: null })))
      .then((r) => {
        if (r.status === 401) { fanNeedRelogin(); return; }
        const state = r.ok && r.body && r.body.ok ? { data: r.body } : { error: true };
        fanCache.set(id, state);
        if (openMemberId === id) paintFan(m, state);
      })
      .catch(() => {
        fanCache.set(id, { error: true });
        if (openMemberId === id) paintFan(m, { error: true });
      });
  }

  if (fanBox) {
    fanBox.addEventListener("click", (e) => {
      const retry = e.target.closest("[data-fan-retry]");
      if (!retry || !openMemberId) return;
      fanCache.delete(openMemberId);
      loadFan(openMemberId, true);
    });
  }
  document.addEventListener("stelnote:auth", () => {
    fanCache.clear();
    if (openMemberId) loadFan(openMemberId, true);
  });

  modal.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]")) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (modal.hidden) return;
    if (e.key === "Escape") { closeModal(); return; }
    if (e.key === "Tab") {
      const focusables = $$('a[href],button:not([disabled])', panel).filter((el) => el.offsetParent !== null);
      if (!focusables.length) return;
      const first = focusables[0], last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  $("#modalSwatch").addEventListener("click", async () => {
    const hex = $("#modalSwatch").dataset.hex || "";
    try {
      await navigator.clipboard.writeText(hex);
      toast(hex.toUpperCase() + " 복사했어요");
    } catch (e) {
      const ta = document.createElement("textarea");
      ta.value = hex;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); toast(hex.toUpperCase() + " 복사했어요"); }
      catch (err) { toast("복사가 안 돼요. " + hex.toUpperCase()); }
      ta.remove();
    }
  });

  /* ---------------- timeline ---------------- */
  const CAT = {
    debut: { label: "데뷔 · 기수", color: "var(--p1)" },
    music: { label: "음원 · 콘서트", color: "var(--p3)" },
    event: { label: "주요 이벤트", color: "var(--p4)" }
  };
  const CAT_HEX = { debut: "#a9e5ff", music: "#f4a5c2", event: "#ffc14b" };

  function renderTimeline() {
    $("#timelineList").innerHTML = DATA.timeline.map((t) => {
      const [y, m, d] = t.date.split("-");
      const cat = CAT[t.cat] || CAT.event;
      return (
        '<li class="tl" data-year="' + y + '" data-cat="' + t.cat + '" style="--cat:' + CAT_HEX[t.cat] + '">' +
          '<span class="tl__dot" aria-hidden="true"></span>' +
          '<article class="tl__card">' +
            '<button type="button" class="tl__star" data-star="t-' + t.date + '"' +
              ' data-star-name="' + escapeHtml(t.title) + '"' +
              ' data-star-sub="' + escapeHtml(y + "." + m + "." + d + " · " + cat.label) + '"' +
              ' data-star-href="index.html?tl=' + encodeURIComponent(t.date) + '#timeline"' +
              ' data-star-color="' + CAT_HEX[t.cat] + '" data-star-type="timeline">★</button>' +
            '<div class="tl__meta">' +
              '<span class="tl__date">' + y + "." + m + "." + d + "</span>" +
              '<span class="tl__tag">' + cat.label + "</span>" +
            "</div>" +
            '<h3 class="tl__title">' + escapeHtml(t.title) + "</h3>" +
            '<p class="tl__desc">' + escapeHtml(t.desc) + "</p>" +
            '<div class="tl__src"><span>출처</span>' +
              t.sources.map((s) => '<a href="' + s.url + '" target="_blank" rel="noopener">' + escapeHtml(s.label) + "</a>").join("") +
            "</div>" +
          "</article>" +
        "</li>"
      );
    }).join("");
  }
  renderTimeline();

  const state = { year: "all", cat: "all" };
  function applyTimelineFilter() {
    let shown = 0;
    $$(".tl").forEach((li) => {
      const okYear = state.year === "all" || li.dataset.year === state.year;
      const okCat = state.cat === "all" || li.dataset.cat === state.cat;
      const ok = okYear && okCat;
      li.classList.toggle("is-hidden", !ok);
      if (ok) shown++;
    });
    $("#timelineEmpty").hidden = shown > 0;
    $("#timelineList").style.display = shown ? "" : "none";
  }
  $("#yearFilters").addEventListener("click", (e) => {
    const btn = e.target.closest(".chip");
    if (!btn) return;
    state.year = btn.dataset.year;
    $$(".chip", $("#yearFilters")).forEach((c) => {
      c.classList.toggle("is-active", c === btn);
      c.setAttribute("aria-selected", String(c === btn));
    });
    applyTimelineFilter();
  });
  $("#catFilters").addEventListener("click", (e) => {
    const btn = e.target.closest(".chip");
    if (!btn) return;
    state.cat = btn.dataset.cat;
    $$(".chip", $("#catFilters")).forEach((c) => {
      c.classList.toggle("is-active", c === btn);
      c.setAttribute("aria-selected", String(c === btn));
    });
    applyTimelineFilter();
  });

  /* ---------------- song widget ---------------- */
  const songs = DATA.songs;
  let currentSong = -1;
  let pickToday = true;

  function seedIndex() {
    const now = new Date();
    const key = fmtISO(now);
    let h = 0;
    for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) % 100000;
    return h % songs.length;
  }
  function renderSong(idx, isToday) {
    currentSong = idx;
    pickToday = isToday !== false;
    const s = songs[idx];
    $("#songTitle").textContent = s.title;
    $("#songArtist").textContent = s.artist;
    $("#songOrig").textContent = s.orig ? "『" + s.orig + "』" : "";
    $("#songBadge").textContent = isToday ? "TODAY'S PICK" : "RANDOM PICK";
    $("#songThemes").innerHTML = (s.themes || []).map((t) =>
      '<span class="theme-tag">' + (THEME_LABEL[t] || t) + "</span>"
    ).join("");
    $("#songLink").href = "https://www.youtube.com/watch?v=" + s.id;
    const star = $("#songStar");
    if (star) {
      const url = "https://www.youtube.com/watch?v=" + s.id;
      star.setAttribute("data-star", "s-" + s.id);
      star.setAttribute("data-star-name", s.title);
      star.setAttribute("data-star-sub", s.artist || "");
      star.setAttribute("data-star-href", url);
      star.setAttribute("data-star-color", "#f4a5c2");
      star.setAttribute("data-star-type", "song");
      if (window.STELNOTE && window.STELNOTE.stars) window.STELNOTE.stars.paint();
    }
    renderPoster(s);
  }

  function renderPoster(s) {
    nowId = "";
    const box = $("#videoBox");
    box.innerHTML = "";
    const poster = document.createElement("button");
    poster.type = "button";
    poster.className = "player__poster";
    poster.id = "posterBtn";
    poster.setAttribute("aria-label", s.title + " 영상 재생");
    poster.innerHTML =
      '<span class="poster__rings" aria-hidden="true"></span>' +
      '<svg class="poster__play" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.14v13.72c0 .8.87 1.3 1.55.9l10.6-6.86a1.06 1.06 0 0 0 0-1.8L9.55 4.24A1.06 1.06 0 0 0 8 5.14z"/></svg>' +
      '<span class="poster__hint">눌러서 재생</span>';
    poster.addEventListener("click", () => playSong(s));
    box.appendChild(poster);
  }

  /* 추천곡 재생은 미니 플레이어(player.js)가 맡는다.
     이 칸이 화면에 보이는 동안은 미니 바가 숨고, 여기서 재생 상태를 보여 준다. */
  const PLAYER_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.14v13.72c0 .8.87 1.3 1.55.9l10.6-6.86a1.06 1.06 0 0 0 0-1.8L9.55 4.24A1.06 1.06 0 0 0 8 5.14z"/></svg>';
  const PLAYER_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h3.4v14H7zM13.6 5H17v14h-3.4z"/></svg>';
  let nowId = "";
  let nowTick = 0;

  function playerApi() {
    return (window.STELNOTE && window.STELNOTE.player) || null;
  }
  function clockText(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    return Math.floor(s / 60) + ":" + pad(s % 60);
  }
  function songMember(s) {
    const name = String(s.artist || "").split("·")[0].trim();
    return DATA.members.find((m) => m.name === name || m.short === name) || null;
  }

  function playSong(s) {
    const api = playerApi();
    if (!api) {
      const box = $("#videoBox");
      box.innerHTML =
        '<iframe src="https://www.youtube-nocookie.com/embed/' + s.id +
        '?autoplay=1&rel=0&modestbranding=1" title="스텔라이브 공식 영상" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>';
      return;
    }
    api.play(s.id);
    buildNow(s);
  }

  function buildNow(s) {
    const box = $("#videoBox");
    const m = songMember(s);
    nowId = s.id;
    if (m) box.style.setProperty("--c", m.color);
    box.innerHTML =
      '<div class="player__now">' +
        '<p class="player__now-badge">NOW PLAYING</p>' +
        (m && m.img ? '<span class="player__now-art"><img src="' + escapeHtml(m.img) + '" alt="" width="152" height="152" loading="lazy" decoding="async"></span>' : "") +
        '<p class="player__now-title">' + escapeHtml(s.title) + "</p>" +
        '<p class="player__now-time mono">—</p>' +
        '<div class="player__now-bar"><i></i></div>' +
        '<div class="player__now-actions">' +
          '<button class="player__now-btn player__now-btn--main" type="button" data-now="toggle"></button>' +
          '<button class="player__now-btn" type="button" data-now="stop">' + T("멈추기") + "</button>" +
        "</div>" +
        '<p class="player__now-hint">' + T("다른 페이지로 넘어가도 미니 플레이어에서 같은 자리로 이어져요. 소리는 유튜브 공식 플레이어로 재생해요.") + "</p>" +
      "</div>";
    const board = $(".player__now", box);
    $("[data-now=\"toggle\"]", board).addEventListener("click", () => {
      const api = playerApi();
      if (api) api.toggle();
    });
    $("[data-now=\"stop\"]", board).addEventListener("click", () => {
      const api = playerApi();
      if (api) api.stop();
      renderPoster(s);
    });
    paintNow();
    clearInterval(nowTick);
    nowTick = setInterval(() => { if (!nowId) return clearInterval(nowTick); paintNow(); }, 1000);
  }

  function paintNow() {
    const board = $("#videoBox .player__now");
    const api = playerApi();
    if (!board || !api) return;
    const st = api.state ? api.state() : {};
    if (st.id && st.id !== nowId) { renderSong(currentSong, pickToday); return; }
    const dur = Number(st.dur) || 0;
    const pos = Number(st.pos) || 0;
    const blocked = !!st.blocked;
    const playing = !!st.playing && !blocked;
    const btn = $("[data-now=\"toggle\"]", board);
    if (btn) {
      btn.innerHTML = (blocked ? "" : playing ? PLAYER_PAUSE : PLAYER_PLAY) +
        (blocked ? T("이어서 재생") : playing ? T("일시정지") : T("재생"));
    }
    const time = $(".player__now-time", board);
    if (time) time.textContent = clockText(pos) + " / " + (dur ? clockText(dur) : "--:--");
    const bar = $(".player__now-bar i", board);
    if (bar) bar.style.width = (dur ? Math.min(100, (pos / dur) * 100) : 0).toFixed(2) + "%";
  }

  document.addEventListener("stelnote:player", (e) => {
    const st = (e && e.detail) || {};
    if (!st.id) { if (nowId) renderSong(currentSong, pickToday); return; }
    if (st.id === nowId) paintNow();
    else if (nowId) renderSong(currentSong, pickToday);
  });

  renderSong(seedIndex(), true);

  $("#shuffleBtn").addEventListener("click", () => {
    if (songs.length < 2) return;
    let idx = currentSong;
    while (idx === currentSong) idx = Math.floor(Math.random() * songs.length);
    renderSong(idx, false);
  });

  /* ---------------- utils ---------------- */
  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  // 연혁 개수 표시
  const evEl = $("#statEvents");
  if (evEl) evEl.textContent = String(DATA.timeline.length);

  /* ---------------- 다른 페이지에서 넘어온 열기 요청 --------------
     검색 결과·라이브에서 `index.html?member=tabi` / `?tl=2023-06-10` 로 들어오면
     그 멤버 프로필이나 연혁 카드를 바로 열어 준다. */
  function openFromUrl() {
    let params;
    try { params = new URLSearchParams(location.search); } catch (e) { return; }
    const member = params.get("member");
    const date = params.get("tl");
    if (member) {
      const m = DATA.members.find((x) => x.id === member);
      if (m) {
        const el = document.getElementById("members");
        if (el) el.scrollIntoView({ block: "start" });
        openMember(m.id);
      }
    } else if (date) {
      setTimeout(() => flashTimeline(date), 200);
    }
  }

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
    setTimeout(() => card.classList.remove("is-flash"), 2400);
  }

  window.STELNOTE = window.STELNOTE || {};
  window.STELNOTE.openMember = openMember;
  window.STELNOTE.flashTimeline = flashTimeline;

  // 언어를 바꾸면 화면에 그려 둔 문구(생일 이름·카드·단위)를 다시 그린다.
  document.addEventListener("stelnote:lang", () => {
    renderCountdown();
    renderMembers(currentGen);
    renderUnits();
    renderYearCalendar();
    paintYearToggle(yearCal && !yearCal.hidden);
    renderSpotlight();
    renderDdayBar();
    if (openMemberId) openMember(openMemberId);
    if (nowId) paintNow();
  });

  openFromUrl();
})();
