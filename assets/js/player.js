/* =========================================================
   STELNOTE (스텔 노트) — player.js
   모든 페이지에서 함께 쓰는 미니 플레이어.
   들었던 곡과 재생 위치를 localStorage(stellnote-player)에 남겨,
   페이지를 옮겨도 같은 자리에서 이어 듣게 한다.
   음악 재생은 유튜브 공식 IFrame 플레이어가 맡는다.
   ========================================================= */
(function () {
  "use strict";

  const KEY = "stellnote-player";
  const KEEP_MS = 12 * 3600000; // 12시간이 지난 재생 위치는 이어 붙이지 않는다
  const MUSIC = "https://panda-lror7l.github.io/stelnote-music/";

  const $ = (sel, root) => (root || document).querySelector(sel);
  const T = (text) => {
    const i18n = window.STELNOTE && window.STELNOTE.i18n;
    return i18n && typeof i18n.t === "function" ? i18n.t(text) : text;
  };
  const lang = () => {
    const i18n = window.STELNOTE && window.STELNOTE.i18n;
    return i18n && typeof i18n.lang === "function" ? i18n.lang() : "ko";
  };
  const songs = () => ((window.PORTAL_DATA || {}).songs || []).filter((s) => s && s.id);
  const songOf = (id) => songs().find((s) => s.id === id) || null;
  const fmtTime = (sec) => {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  };

  /* ---------------- 저장된 상태 ---------------- */
  function read() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "null");
      if (!v || typeof v !== "object") return null;
      if (typeof v.id !== "string" || !v.id) return null;
      const at = Number(v.at) || 0;
      return {
        id: v.id,
        pos: Math.max(0, Number(v.pos) || 0),
        playing: !!v.playing,
        at: at,
        dur: Math.max(0, Number(v.dur) || 0)
      };
    } catch (e) {
      return null;
    }
  }
  function write() {
    if (!cur) return;
    try {
      localStorage.setItem(KEY, JSON.stringify({
        v: 1, id: cur.id, pos: Math.round(pos), playing: playing, dur: Math.round(dur), at: Date.now()
      }));
    } catch (e) {}
  }
  function clear() {
    try { localStorage.removeItem(KEY); } catch (e) {}
  }

  /* ---------------- 상태 ---------------- */
  let cur = null;        // 지금 곡 { id, title, artist, ... }
  let pos = 0;           // 마지막으로 확인한 재생 위치(초)
  let dur = 0;
  let playing = false;
  let blocked = false;   // 브라우저가 자동 재생을 막은 상태
  let loading = false;   // 플레이어 준비 중
  let yt = null;
  let ready = false;
  let wantPlay = false;
  let saveAt = 0;
  let progress = 0;      // 0~1

  const saved = read();
  if (saved) {
    const s = songOf(saved.id);
    if (s && Date.now() - saved.at < KEEP_MS) {
      cur = s;
      pos = saved.pos;
      dur = saved.dur;
      wantPlay = saved.playing;
    } else if (Date.now() - saved.at >= KEEP_MS) {
      clear();
    }
  }

  /* ---------------- 유튜브 IFrame API ---------------- */
  let apiPromise = null;
  function whenApi() {
    if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
    if (apiPromise) return apiPromise;
    apiPromise = new Promise((resolve, reject) => {
      const prev = window.onYouTubeIframeAPIReady;
      const tag = document.createElement("script");
      function finish() {
        clearTimeout(timer);
        tag.onerror = null;
        if (window.onYouTubeIframeAPIReady === onReady) window.onYouTubeIframeAPIReady = prev;
        if (window.YT && window.YT.Player) resolve(window.YT);
        else { tag.remove(); reject(new Error("yt api")); }
      }
      function onReady() {
        if (typeof prev === "function") { try { prev(); } catch (e) {} }
        finish();
      }
      window.onYouTubeIframeAPIReady = onReady;
      const timer = setTimeout(finish, 8000);
      tag.src = "https://www.youtube.com/iframe_api";
      tag.async = true;
      tag.onerror = finish;
      document.head.appendChild(tag);
    }).catch((error) => { apiPromise = null; throw error; });
    return apiPromise;
  }

  function mount() {
    let host = $("#miniPlayerHost");
    if (!host) {
      host = document.createElement("div");
      host.id = "miniPlayerHost";
      host.className = "mini__host";
      host.setAttribute("aria-hidden", "false");
      document.body.appendChild(host);
    }
    return host;
  }

  function createPlayer() {
    loading = true;
    blocked = false;
    paint();
    return whenApi().then(() => {
      if (!cur || !wantPlay) return;
      const host = mount();
      if (yt) return yt;
      const frame = document.createElement("div");
      frame.id = "miniPlayerFrame";
      host.appendChild(frame);
      return new Promise((resolve) => {
        yt = new window.YT.Player(frame, {
          width: "1", height: "1",
          videoId: cur.id,
          playerVars: {
            autoplay: 0, controls: 0, disablekb: 1, fs: 0, playsinline: 1,
            modestbranding: 1, rel: 0, start: Math.floor(pos)
          },
          events: {
            onReady: (e) => {
              ready = true;
              loading = false;
              try { e.target.setVolume(100); } catch (err) {}
              dur = Number(e.target.getDuration && e.target.getDuration()) || dur;
              if (wantPlay) attempt();
              paint();
              resolve(yt);
            },
            onStateChange: (e) => {
              const S = window.YT.PlayerState;
              if (e.data === S.PLAYING) {
                playing = true; blocked = false; loading = false; paint(); write(); emit();
              } else if (e.data === S.PAUSED) {
                playing = false; syncTime(); paint(); write();
              } else if (e.data === S.ENDED) {
                playing = false; pos = 0; paint(); write(); nextSong(1, true);
              } else if (e.data === S.BUFFERING) {
                loading = true; paint();
              }
            },
            onError: () => {
              loading = false; playing = false;
              blocked = false;
              paint();
            }
          }
        });
      });
    }).catch(() => {
      if (!cur || !wantPlay) return;
      loading = playing = wantPlay = false;
      blocked = true;
      paint(); write(); emit();
    });
  }

  // 자동 재생 시도 — 막히면 1탭 버튼을 띄운다.
  function attempt() {
    if (!yt || !ready) return;
    wantPlay = false;
    try { yt.loadVideoById({ videoId: cur.id, startSeconds: Math.max(0, Math.floor(pos)) }); } catch (e) {}
    try { yt.playVideo(); } catch (e) {}
    setTimeout(() => {
      if (!playing) {
        blocked = true;
        loading = false;
        paint();
      }
    }, 2400);
  }

  function syncTime() {
    if (yt && ready && typeof yt.getCurrentTime === "function") {
      const t = Number(yt.getCurrentTime());
      if (isFinite(t) && t >= 0) pos = t;
    }
  }

  /* ---------------- 조작 ---------------- */
  function play(id, startAt) {
    const s = songOf(id);
    if (!s) return;
    const changed = !cur || cur.id !== s.id;
    if (changed) {
      cur = s;
      pos = Number(startAt) || 0;
      dur = 0;
      progress = 0;
      blocked = false;
      if (yt && ready) {
        wantPlay = true;
        try { yt.loadVideoById({ videoId: s.id, startSeconds: Math.floor(pos) }); } catch (e) {}
        try { yt.playVideo(); } catch (e) {}
        setTimeout(() => { if (!playing) { blocked = true; paint(); } }, 2400);
      } else {
        wantPlay = true;
        playing = false; // PLAYING 이벤트가 올 때까지 대기
        createPlayer();
      }
    } else {
      wantPlay = true;
      if (!yt) createPlayer();
      else { try { yt.playVideo(); } catch (e) {} }
    }
    paint();
    write();
    emit();
  }

  function toggle() {
    if (!cur) return;
    if (!yt || !ready) {
      wantPlay = true;
      createPlayer();
      return;
    }
    if (playing) {
      try { yt.pauseVideo(); } catch (e) {}
      playing = false;
      syncTime();
      paint(); write(); emit();
      return;
    }
    if (blocked) { resume(); return; }
    try { yt.playVideo(); } catch (e) {}
    playing = true;
    paint(); emit();
  }

  // 1탭으로 이어 듣기 — 브라우저가 요구하는 사용자 동작 안에서 부른다.
  function resume() {
    if (!cur) return;
    if (!yt || !ready) {
      wantPlay = true;
      blocked = false;
      createPlayer();
      return;
    }
    blocked = false;
    wantPlay = false;
    try { yt.playVideo(); } catch (e) {}
    setTimeout(() => {
      if (!playing) { blocked = true; paint(); }
    }, 2400);
    paint();
  }

  function pause() {
    wantPlay = loading = false;
    if (yt && ready) { try { yt.pauseVideo(); } catch (e) {} }
    playing = false;
    blocked = false;
    syncTime();
    paint(); write(); emit();
  }

  function stop() {
    wantPlay = blocked = loading = false;
    if (yt && ready) { try { yt.stopVideo(); } catch (e) {} }
    playing = false;
    cur = null;
    pos = 0; dur = 0; progress = 0;
    clear();
    paint(); emit();
  }

  function nextSong(dir, fromEnd) {
    const list = songs();
    if (!cur || !list.length) return;
    const i = list.findIndex((s) => s.id === cur.id);
    const n = list[(i + (dir || 1) + list.length) % list.length];
    if (!n) return;
    if (fromEnd) { play(n.id, 0); return; }
    play(n.id, 0);
  }

  function seek(ratio) {
    if (!cur || !yt || !ready) return;
    const total = dur || (yt.getDuration && yt.getDuration()) || 0;
    if (!total) return;
    const target = Math.max(0, Math.min(total - 1, total * ratio));
    try { yt.seekTo(target, true); } catch (e) {}
    pos = target;
    progress = ratio;
    paint();
    write();
  }

  /* ---------------- 그리기 ---------------- */
  let bar = null;
  let els = null;

  function build() {
    bar = document.createElement("div");
    bar.className = "mini";
    bar.id = "miniPlayer";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", T("미니 플레이어"));
    bar.hidden = true;
    bar.innerHTML =
      '<a class="mini__art" id="miniArt" href="' + MUSIC + '" target="_blank" rel="noopener" aria-label="' + T("뮤직 플레이어에서 열기") + '"></a>' +
      '<div class="mini__body">' +
        '<p class="mini__title" id="miniTitle">—</p>' +
        '<p class="mini__sub" id="miniSub"></p>' +
      '</div>' +
      '<button class="mini__btn mini__btn--skip" type="button" id="miniPrev" aria-label="' + T("이전 곡") + '">' +
        '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h2v14H7zM20 5v14L10 12z"/></svg>' +
      '</button>' +
      '<button class="mini__btn mini__btn--play" type="button" id="miniPlay" aria-label="' + T("재생") + '"></button>' +
      '<button class="mini__resume" type="button" id="miniResume" hidden>' + T("이어서 재생") + '</button>' +
      '<button class="mini__btn mini__btn--skip" type="button" id="miniNext" aria-label="' + T("다음 곡") + '">' +
        '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M15 5h2v14h-2zM4 5v14l10-7z"/></svg>' +
      '</button>' +
      '<button class="mini__btn mini__btn--close" type="button" id="miniClose" aria-label="' + T("미니 플레이어 닫기") + '">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>' +
      '</button>' +
      '<div class="mini__bar" id="miniBar" role="slider" tabindex="0" aria-label="' + T("재생 위치") + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>';
    document.body.appendChild(bar);

    els = {
      art: $("#miniArt", bar),
      title: $("#miniTitle", bar),
      sub: $("#miniSub", bar),
      play: $("#miniPlay", bar),
      resume: $("#miniResume", bar),
      prev: $("#miniPrev", bar),
      next: $("#miniNext", bar),
      close: $("#miniClose", bar),
      track: $("#miniBar", bar),
      fill: $("#miniBar i", bar)
    };

    els.play.addEventListener("click", toggle);
    els.resume.addEventListener("click", resume);
    els.prev.addEventListener("click", () => nextSong(-1));
    els.next.addEventListener("click", () => nextSong(1));
    els.close.addEventListener("click", stop);
    els.track.addEventListener("click", (e) => {
      const r = els.track.getBoundingClientRect();
      if (!r.width) return;
      seek(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)));
    });
    els.track.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { e.preventDefault(); seek(Math.min(1, progress + 0.05)); }
      if (e.key === "ArrowLeft") { e.preventDefault(); seek(Math.max(0, progress - 0.05)); }
    });
    els.art.addEventListener("click", () => { if (cur) els.art.href = MUSIC + "?song=" + encodeURIComponent(cur.id); });
  }

  const PLAY_ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.14v13.72c0 .8.87 1.3 1.55.9l10.6-6.86a1.06 1.06 0 0 0 0-1.8L9.55 4.24A1.06 1.06 0 0 0 8 5.14z"/></svg>';
  const PAUSE_ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h3.4v14H7zM13.6 5H17v14h-3.4z"/></svg>';

  function artFor(song) {
    const data = window.PORTAL_DATA || {};
    const name = String((song && song.artist) || "").split("·")[0].trim();
    const list = (data.members || []).concat(data.founder ? [data.founder] : []);
    const m = list.find((x) => x && (x.name === name || x.short === name));
    return m && m.img ? { img: m.img, color: m.color } : { img: "", color: "" };
  }

  function paint() {
    if (!bar) build();
    const on = !!cur;
    bar.hidden = !on;
    bar.classList.toggle("is-on", on);
    document.documentElement.classList.toggle("is-mini", on);
    if (!on) return;

    const art = artFor(cur);
    bar.style.setProperty("--c", art.color || "#ad97f3");
    els.art.innerHTML = art.img
      ? '<img src="' + art.img + '" alt="" width="84" height="84" loading="lazy" decoding="async">'
      : '<span class="mini__star" aria-hidden="true">✦</span>';
    els.art.href = MUSIC + "?song=" + encodeURIComponent(cur.id);
    const showResume = blocked && !playing;
    els.title.textContent = cur.title || "";
    els.sub.textContent = loading && !playing && !showResume
      ? T("이어 붙이는 중…")
      : (cur.artist || "") + (dur ? " · " + fmtTime(pos) + " / " + fmtTime(dur) : "");

    els.resume.hidden = !showResume;
    els.resume.textContent = T("이어서 재생");
    els.play.hidden = showResume;
    els.play.innerHTML = playing ? PAUSE_ICON : PLAY_ICON;
    els.play.setAttribute("aria-label", playing ? T("일시정지") : T("재생"));
    els.prev.setAttribute("aria-label", T("이전 곡"));
    els.next.setAttribute("aria-label", T("다음 곡"));
    els.close.setAttribute("aria-label", T("미니 플레이어 닫기"));
    bar.classList.toggle("is-loading", loading && !playing && !showResume);
    bar.classList.toggle("is-blocked", showResume);

    const ratio = dur ? Math.max(0, Math.min(1, pos / dur)) : progress;
    progress = ratio;
    els.fill.style.width = (ratio * 100).toFixed(2) + "%";
    els.track.setAttribute("aria-valuenow", String(Math.round(ratio * 100)));
    els.track.setAttribute("aria-valuetext", fmtTime(pos) + " / " + fmtTime(dur || pos));
  }

  function emit() {
    document.dispatchEvent(new CustomEvent("stelnote:player", {
      detail: {
        id: cur ? cur.id : "",
        title: cur ? cur.title : "",
        artist: cur ? cur.artist : "",
        playing: playing,
        blocked: blocked,
        loading: loading,
        pos: pos,
        dur: dur
      }
    }));
  }

  /* ---------------- 1초 진행 · 3초 저장 ---------------- */
  setInterval(() => {
    if (!cur) return;
    if (playing && yt && ready) {
      syncTime();
      dur = Number(yt.getDuration && yt.getDuration()) || dur;
      const ratio = dur ? Math.max(0, Math.min(1, pos / dur)) : 0;
      progress = ratio;
      if (els) {
        els.fill.style.width = (ratio * 100).toFixed(2) + "%";
        els.track.setAttribute("aria-valuenow", String(Math.round(ratio * 100)));
        els.fill.parentNode.setAttribute("aria-valuetext", fmtTime(pos) + " / " + fmtTime(dur));
        els.sub.textContent = (cur.artist || "") + " · " + fmtTime(pos) + " / " + fmtTime(dur);
      }
      if (Date.now() - saveAt > 3000) { saveAt = Date.now(); write(); }
    }
  }, 1000);

  function flush() {
    if (!cur) return;
    syncTime();
    write();
  }
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => { if (document.hidden) flush(); });

  /* ---------------- 페이지 안 전체 플레이어와의 연결 ----------------
     index.html 의 추천곡 칸이 화면에 보이면 미니 바는 숨긴다(같은 소리를 두 곳에서 다루지 않게). */
  const songBox = $("#song");
  if (songBox && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        document.documentElement.classList.toggle("song-in-view", en.isIntersecting);
      });
    }, { threshold: 0.25 });
    io.observe(songBox);
  }

  document.addEventListener("stelnote:lang", () => {
    if (!bar) return;
    paint();
  });

  /* ---------------- 처음 상태 ---------------- */
  if (cur) {
    paint();
    // 지난번에 듣고 있던 곡은 조용히 이어 붙인다. 브라우저가 막으면 1탭 버튼이 뜬다.
    if (wantPlay) createPlayer();
  }

  window.STELNOTE = window.STELNOTE || {};
  window.STELNOTE.player = {
    play: function (id, startAt) { play(id, startAt); },
    toggle: toggle,
    pause: pause,
    resume: resume,
    stop: stop,
    next: function () { nextSong(1); },
    prev: function () { nextSong(-1); },
    state: function () {
      return { id: cur ? cur.id : "", playing: playing, blocked: blocked, pos: pos, dur: dur };
    }
  };
})();
