/* =========================================================
   STELNOTE (스텔 노트) — broadcasts.js
   최근 7일 방송 기록 (live.html #week7)
   치지직 공개 다시보기 목록으로 만든 assets/data/broadcasts.json 을 그린다.
   ========================================================= */
(function () {
  "use strict";

  const host = document.querySelector("#bcGrid");
  if (!host) return;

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
  const DAYS = 7;
  const WEEKDAY = {
    ko: ["일", "월", "화", "수", "목", "금", "토"],
    en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    ja: ["日", "月", "火", "水", "木", "金", "土"]
  };
  const MONTH_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  let items = [];
  let generated = "";

  /* ---------------- 시간 도우미 ---------------- */

  function kstDate(offsetDays) {
    const d = new Date(Date.now() + (offsetDays || 0) * 86400000);
    try {
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit"
      }).formatToParts(d);
      const get = (t) => parts.find((p) => p.type === t).value;
      return get("year") + "-" + get("month") + "-" + get("day");
    } catch (e) {
      const k = new Date(d.getTime() + 9 * 3600000);
      return k.getUTCFullYear() + "-" + String(k.getUTCMonth() + 1).padStart(2, "0") + "-" + String(k.getUTCDate()).padStart(2, "0");
    }
  }

  // "2026-12-09T22:10" (KST) → 그 순간의 ms
  function moment(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(String(iso || ""));
    if (!m) return NaN;
    return Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4] - 9, +m[5]);
  }

  const dayKeyOf = (ms) => {
    const k = new Date(ms + 9 * 3600000);
    return k.getUTCFullYear() + "-" + String(k.getUTCMonth() + 1).padStart(2, "0") + "-" + String(k.getUTCDate()).padStart(2, "0");
  };

  function minutesLabel(min, short) {
    const lang = langOf();
    const h = Math.floor(min / 60);
    const m = Math.round(min % 60);
    if (lang === "en") {
      if (!h) return m + (short ? "m" : " min");
      return h + "h" + (m ? " " + m + "m" : "");
    }
    if (lang === "ja") return h ? h + "時間" + (m ? m + "分" : "") : m + "分";
    return h ? h + "시간" + (m ? " " + m + "분" : "") : m + "분";
  }

  function timeLabel(iso) {
    const s = String(iso || "");
    return s.length >= 16 ? s.slice(11, 16) : "";
  }

  function dayLabel(key, short) {
    const [y, m, d] = key.split("-").map(Number);
    const wd = new Date(Date.UTC(y, m - 1, d, 3)).getUTCDay();
    const lang = langOf();
    const names = WEEKDAY[lang] || WEEKDAY.ko;
    if (lang === "en") return short ? m + "/" + d : MONTH_EN[m - 1] + " " + d;
    if (lang === "ja") return short ? m + "/" + d : m + "月" + d + "日";
    return short ? m + "/" + d : m + "월 " + d + "일";
  }

  /* ---------------- 하루 경계로 자르기 ---------------- */

  function segmentsOf(item, days) {
    const start = moment(item.s);
    const end = moment(item.e);
    if (!isFinite(start) || !isFinite(end) || end <= start) return [];
    const out = [];
    days.forEach((key) => {
      const dayStart = Date.UTC(...key.split("-").map((v, i) => (i === 1 ? Number(v) - 1 : Number(v))), 0 - 9, 0, 0);
      const dayEnd = dayStart + 86400000;
      const from = Math.max(start, dayStart);
      const to = Math.min(end, dayEnd);
      if (to - from < 60000) return;
      out.push({
        key: key,
        left: ((from - dayStart) / 86400000) * 100,
        width: Math.max(0.5, ((to - from) / 86400000) * 100),
        from: from,
        to: to
      });
    });
    return out;
  }

  /* ---------------- 그리기 ---------------- */

  const members = (Array.isArray(DATA.members) ? DATA.members.slice() : [])
    .concat(DATA.founder ? [DATA.founder] : [])
    .filter((m) => m && m.id);
  const memberOf = (id) => members.find((m) => m.id === id) || null;
  const nameOf = (id) => {
    const m = memberOf(id);
    if (!m) return id;
    return langOf() === "ko" ? m.name : m.nameEn || m.name;
  };
  const shortOf = (id) => {
    const m = memberOf(id);
    if (!m) return id;
    return langOf() === "ko" ? m.name : String(m.nameEn || m.name).split(" ").pop();
  };
  const colorOf = (id) => {
    const m = memberOf(id);
    return (m && m.color) || "#ad97f3";
  };

  function buildDays() {
    const out = [];
    for (let i = DAYS - 1; i >= 0; i--) out.push(kstDate(-i));
    return out;
  }

  function countLabel(n) {
    return langOf() === "en" ? n + (n === 1 ? " stream" : " streams") : n + T("회");
  }

  function render() {
    const days = buildDays();
    const today = days[days.length - 1];

    // 멤버별로 모으기
    const byMember = new Map();
    items.forEach((item) => {
      const segs = segmentsOf(item, days);
      if (!segs.length) return;
      if (!byMember.has(item.m)) byMember.set(item.m, { id: item.m, segs: [], min: 0, count: 0 });
      const box = byMember.get(item.m);
      segs.forEach((s) => box.segs.push({ seg: s, item: item }));
      box.min += segs.reduce((sum, seg) => sum + (seg.to - seg.from) / 60000, 0);
      box.count += 1;
    });

    const rows = Array.from(byMember.values()).sort((a, b) => b.min - a.min || b.count - a.count);

    const links = document.querySelector("#bcLinks");
    if (links) {
      const list = links.querySelector("ul");
      list.textContent = "";
      rows.forEach((row) => {
        const events = new Set(row.segs.map(({ item }) => item));
        events.forEach((item) => {
          if (!item.no) return;
          const li = document.createElement("li");
          const a = document.createElement("a");
          a.href = "https://chzzk.naver.com/video/" + item.no;
          a.target = "_blank";
          a.rel = "noopener";
          a.textContent = nameOf(row.id) + " · " + String(item.s).replace("T", " ") + " KST · " + (item.t || item.no);
          li.appendChild(a);
          list.appendChild(li);
        });
      });
      links.hidden = !list.childElementCount;
    }
    if (!rows.length) {
      host.innerHTML = "";
      const empty = document.querySelector("#bcEmpty");
      if (empty) empty.hidden = false;
      paintStat(0, 0, "");
      paintStamp();
      return;
    }
    const emptyBox = document.querySelector("#bcEmpty");
    if (emptyBox) emptyBox.hidden = true;

    const totalMin = rows.reduce((sum, r) => sum + r.min, 0);
    const totalCount = rows.reduce((sum, r) => sum + r.count, 0);
    paintStat(totalMin, totalCount, rows[0] ? nameOf(rows[0].id) : "");

    // 요일별 합계
    const dayTotals = {};
    days.forEach((k) => { dayTotals[k] = 0; });
    rows.forEach((row) => row.segs.forEach(({ seg }) => {
      dayTotals[seg.key] += (seg.to - seg.from) / 60000;
    }));

    const head =
      '<div class="bcrow bcrow--head" role="row">' +
        '<div class="bcrow__who"><span class="bcrow__who-lab">' + esc(T("멤버")) + "</span></div>" +
        '<div class="bcrow__days">' +
          days.map((k) =>
            '<div class="bcrow__day' + (k === today ? " is-today" : "") + '">' +
              '<span class="bcrow__date">' + esc(dayLabel(k)) + "</span>" +
              '<span class="bcrow__wd">' + esc((WEEKDAY[langOf()] || WEEKDAY.ko)[new Date(Date.UTC(...k.split("-").map((v, i) => (i === 1 ? Number(v) - 1 : Number(v))), 3)).getUTCDay()]) + "</span>" +
              '<span class="bcrow__daysum">' + (dayTotals[k] ? esc(minutesLabel(dayTotals[k], true)) : "–") + "</span>" +
            "</div>"
          ).join("") +
        "</div>" +
      "</div>" +
      "";

    const body = rows.map((row) => {
      const memberHref = row.id === DATA.founder?.id ? "index.html#founder"
        : "index.html?member=" + encodeURIComponent(row.id) + "#members";
      return (
        '<div class="bcrow" role="row" style="--c:' + esc(colorOf(row.id)) + '">' +
          '<div class="bcrow__who">' +
            '<a class="bcrow__name" href="' + esc(memberHref) + '">' +
              '<span class="bcrow__dot" aria-hidden="true"></span>' + esc(shortOf(row.id)) +
            "</a>" +
            '<span class="bcrow__sum">' + esc(minutesLabel(row.min)) + " · " + esc(countLabel(row.count)) + "</span>" +
          "</div>" +
          '<div class="bcrow__days">' +
            days.map((k) => {
              const dayBlocks = row.segs.filter((x) => x.seg.key === k).map(({ seg, item }) => {
                const label = timeLabel(item.s) + "~" + timeLabel(item.e) + " · " + nameOf(row.id) + (item.t ? " · " + item.t : "");
                const href = item.no ? "https://chzzk.naver.com/video/" + item.no
                  : memberOf(item.m)?.chzzk || "https://chzzk.naver.com/";
                return '<a class="bcseg" href="' + esc(href) + '"' +
                  ' target="_blank" rel="noopener" style="left:' + seg.left.toFixed(2) + "%;width:" + seg.width.toFixed(2) + '%"' +
                  ' title="' + esc(label) + '" aria-label="' + esc(label) + '"></a>';
              }).join("");
              return '<div class="bcrow__day' + (k === today ? " is-today" : "") + '"><div class="bcrow__track">' + dayBlocks + "</div></div>";
            }).join("") +
          "</div>" +
        "</div>"
      );
    }).join("");

    host.innerHTML = head + body;
    paintStamp();
  }

  function paintStat(totalMin, totalCount, topName) {
    const total = document.querySelector("#bcTotal");
    const count = document.querySelector("#bcCount");
    const top = document.querySelector("#bcTop");
    if (total) total.textContent = totalMin ? minutesLabel(totalMin) : "–";
    if (count) count.textContent = totalCount ? String(totalCount) : "–";
    if (top) top.textContent = topName || "–";
  }

  function paintStamp() {
    const el = document.querySelector("#bcStamp");
    if (!el) return;
    if (!items.length) {
      el.textContent = "";
      return;
    }
    const when = generated ? String(generated).replace("T", " ").slice(0, 16) : "";
    el.textContent = when ? T("마지막 기록") + " · " + when : "";
  }

  /* ---------------- 불러오기 ---------------- */

  function bucket() {
    // 10분마다 새 주소 — Service Worker·브라우저 캐시에 예전 파일이 남지 않게
    return Math.floor(Date.now() / 600000);
  }

  function takeData(data) {
    const list = (data && Array.isArray(data.items)) ? data.items : [];
    items = list.filter((x) => x && x.m && x.s && x.e);
    generated = (data && data.generated) || "";
    render();
  }

  function emptyState() {
    items = [];
    render();
    const note = document.querySelector("#bcNote");
    if (note) note.hidden = false;
  }

  let loadedBucket = -1;
  function load() {
    const current = loadedBucket = bucket();
    fetch("assets/data/broadcasts.json?v=" + current, { cache: "no-cache" })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("HTTP " + res.status))))
      .then((data) => { if (current === loadedBucket) takeData(data); })
      .catch(() => { if (!items.length) emptyState(); else render(); });
  }

  document.addEventListener("stelnote:lang", () => { if (items.length) render(); });
  function refreshIfDue() {
    if (!document.hidden && loadedBucket !== bucket()) load();
  }
  document.addEventListener("visibilitychange", refreshIfDue);
  setInterval(refreshIfDue, 60000);
  load();
})();
