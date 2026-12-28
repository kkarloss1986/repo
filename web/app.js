/* KEK Cinema Web TV / Samsung Tizen v3.8.12 — Full Android-TV-Parity Client (100% NAS-FREE!) */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);

  // Unified 5-tab order matching Android TV HomeShell (home_shell.dart) 1:1 — Search sits at top of Home!
  const ADULT_TABS = [
    { id: "home", icon: "🏠", label: "Domů" },
    { id: "livetv", icon: "📺", label: "Živá TV" },
    { id: "audio", icon: "🎧", label: "Audio" },
    { id: "books", icon: "📖", label: "Knihy" },
    { id: "my", icon: "🔖", label: "Moje" },
    { id: "system", icon: "⚙️", label: "Systém" },
  ];
  const KIDS_TABS = [
    { id: "home", icon: "✨", label: "Pohádky" },
    { id: "livetv", icon: "📺", label: "Živá TV" },
    { id: "audio", icon: "🎧", label: "Audio" },
    { id: "books", icon: "📖", label: "Knížky" },
    { id: "games", icon: "🎮", label: "Hry" },
    { id: "system", icon: "🔒", label: "Rodič" },
  ];

  const PROFILE_COLORS = ["#6366f1", "#ec4899", "#14b8a6", "#f59e0b", "#0ea5e9", "#8b5cf6", "#ef4444", "#22c55e"];

  // Neutral template profiles — every visitor gets their own private profiles in localStorage
  const DEFAULT_PROFILES = [
    { id: "main", name: "Hlavní profil", color: "#6366f1", kids: false },
  ];

  const SAGAS = [
    { title: "⚡ Harry Potter (sága)", q: "Harry Potter", icon: "⚡" },
    { title: "💍 Pán prstenů & Hobit", q: "Lord of the Rings", icon: "💍" },
    { title: "🌌 Star Wars", q: "Star Wars", icon: "🌌" },
    { title: "🕶️ Matrix", q: "The Matrix", icon: "🕶️" },
    { title: "🤠 Indiana Jones", q: "Indiana Jones", icon: "🤠" },
    { title: "🦖 Jurský park", q: "Jurassic Park", icon: "🦖" },
    { title: "🦸 Avengers / Marvel", q: "Avengers", icon: "🦸" },
  ];

  const PRVNI_CTENI_STORIES = [
    {
      id: "kids_kocicka",
      title: "🐱 Kočička Míca a klubíčko",
      author: "První čtení (pro nejmenší)",
      paragraphs: [
        "Malá kočička Míca měla ráda červené klubíčko. Jednoho rána se klubíčko rozkutálelo po celé zahradě až k potůčku.",
        "Míca běžela za ním a potkala ježka Tondu. „Ahoj Tondo, neviděl jsi moje klubíčko?“ zeptala se tiše.",
        "Ježek se usmál a ukázal packou pod starý dub. Tam leželo klubíčko v měkkém mechu. Míca mu poděkovala a společně si hráli až do večera.",
      ],
    },
    {
      id: "kids_pejsek",
      title: "🐶 Pejsek Alík a ztracená bačkora",
      author: "První čtení (slabikování)",
      paragraphs: [
        "Ráno hledal Honzík svou modrou bačkoru. Pod postelí nebyla, ani u dveří. Najednou uslyšel tiché ťapání ze zahrady.",
        "To pejsek Alík si půjčil bačkoru jako domeček pro plyšového medvídka. Honzík se zasmál, pohladil Alíka a dal medvídkovi vlastní pelíšek.",
      ],
    },
    {
      id: "kids_hvezdicka",
      title: "⭐ O zvědavé hvězdičce",
      author: "První čtení (na dobrou noc)",
      paragraphs: [
        "Vysoko na noční obloze svítila maličká hvězdička Bětka. Chtěla vědět, o čem se zdá dětem na zemi.",
        "Snesla se k oknu a poslouchala pohádku o drakovi, který místo ohně chrlil barevné bubliny. Hvězdička se spokojeně vrátila na nebe a svítila dětem na klidný spánek.",
      ],
    },
  ];

  const THEMES = [
    { cls: "theme-parchment", label: "📜 Pergamen" },
    { cls: "theme-evening", label: "🕯️ Večerní" },
    { cls: "theme-night", label: "🌙 Noční" },
    { cls: "theme-light", label: "☀️ Světlý" },
  ];

  function loadJson(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key) || "null") ?? fallback; } catch { return fallback; }
  }
  function saveJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }

  const state = {
    tab: "home",
    profiles: loadJson("kek_w_profiles", DEFAULT_PROFILES),
    profileId: localStorage.getItem("kek_w_profile_id") || "main",
    pin: localStorage.getItem("kek_w_pin") || "1234",
    kids: localStorage.getItem("kek_w_kids") === "1",
    wsUser: localStorage.getItem("kek_web_ws_user") || "",
    wsToken: localStorage.getItem("kek_web_ws_token") || "",
    debridProvider: localStorage.getItem("kek_w_debrid_prov") || "realdebrid",
    debridKey: localStorage.getItem("kek_w_debrid_key") || "",
    customM3u: loadJson("kek_w_m3u", []),
    tvMode: "channels", // "channels" | "epg"
    tvCat: "cz",
    tvChannels: [],
    tvCategories: [],
    epgChannelId: "ct_1",
    audioSub: "radios", // "radios" | "audiobooks" | "books"
    searchScope: "movies",
    hls: null,
    activeVideoIdx: -1,
    ttsAudio: null,
    ttsQueue: [],
    reader: {
      id: "", title: "", author: "", bookInfo: [], pages: [], pageIdx: 0,
      themeIdx: 0, fontSize: 19, kidsSyllables: false, translated: false,
      translatedPages: {}, speaking: false,
    },
  };

  function activeProfile() {
    if (!Array.isArray(state.profiles) || !state.profiles.length) {
      state.profiles = DEFAULT_PROFILES.map((p) => ({ ...p }));
    }
    return state.profiles.find((p) => p.id === state.profileId) || state.profiles[0];
  }
  function pKey(suffix) { return `kek_w_p_${state.profileId}_${suffix}`; }
  function getFavorites() { return loadJson(pKey("favs"), []); }
  function setFavorites(arr) { saveJson(pKey("favs"), arr.slice(0, 60)); }
  function getHistory() { return loadJson(pKey("hist"), []); }
  function pushHistory(item) {
    const arr = getHistory().filter((x) => x.id !== item.id);
    arr.unshift({ ...item, ts: Date.now() });
    saveJson(pKey("hist"), arr.slice(0, 24));
  }
  function getStars() { return Number(localStorage.getItem(pKey("stars")) || "0"); }
  function addStars(n) { localStorage.setItem(pKey("stars"), String(getStars() + n)); }
  function getSavedBooks() { return loadJson(pKey("books"), []); }
  function saveBookProgress(book) {
    const arr = getSavedBooks().filter((b) => b.id !== book.id);
    arr.unshift({ ...book, ts: Date.now() });
    saveJson(pKey("books"), arr.slice(0, 20));
  }

  function showToast(msg, ms = 3200) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.remove("hidden");
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.add("hidden"), ms);
  }

  function esc(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  async function apiGet(path) {
    const r = await fetch(path);
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || `HTTP ${r.status}`);
    return data;
  }
  // -------------------------------------------------------------------------
  // Hardware Capability Detection & Smart Stream Recommender (Web TV)
  // -------------------------------------------------------------------------
  function detectDeviceHardware() {
    const v = document.createElement("video");
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const maxW = Math.round((window.screen?.width || window.innerWidth || 1920) * dpr);
    const maxH = Math.round((window.screen?.height || window.innerHeight || 1080) * dpr);
    const is4k = Math.max(maxW, maxH) >= 3200;
    const is1080p = Math.max(maxW, maxH) >= 1600;
    const canHevc = !!(v.canPlayType && (v.canPlayType('video/mp4; codecs="hvc1.1.6.L93.B0"') || v.canPlayType('video/mp4; codecs="hev1.1.6.L93.B0"')));
    const canAv1 = !!(v.canPlayType && v.canPlayType('video/mp4; codecs="av01.0.04M.08"'));
    const canHdr = !!(window.matchMedia && window.matchMedia("(dynamic-range: high)").matches);
    const canMkv = !!(v.canPlayType && v.canPlayType("video/x-matroska"));
    const ramGb = navigator.deviceMemory || 0;
    const cores = navigator.hardwareConcurrency || 0;
    const mbps = navigator.connection?.downlink || 0;
    const resLabel = is4k ? "4K UHD" : is1080p ? "Full HD 1080p" : "HD 720p";
    const summary = [
      `🖥️ ${resLabel}`,
      `H.264 ✅`,
      `HEVC ${canHevc ? "✅" : "❌"}`,
      canHdr ? "HDR ✅" : "SDR",
      ramGb ? `${ramGb} GB RAM` : "",
      mbps ? `~${Math.round(mbps)} Mb/s` : "",
    ].filter(Boolean).join(" • ");
    return { is4k, is1080p, canHevc, canAv1, canHdr, canMkv, ramGb, cores, mbps, resLabel, summary };
  }
  const DEVICE_HW = detectDeviceHardware();

  function normTokens(s) {
    const stop = new Set(["the", "and", "for", "with", "from", "that", "this", "cz", "sk", "dabing", "titulky", "hd", "uhd", "bluray", "webrip", "webdl", "mp4", "mkv", "avi", "x264", "x265", "hevc", "1080p", "720p", "2160p", "4k"]);
    return String(s || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim()
      .split(/\s+/)
      .filter((w) => w.length >= 2 && !stop.has(w) && !/^(?:19|20)\d{2}$/.test(w));
  }

  function titleMatchRatio(fileName, targetQueries) {
    const fNorm = String(fileName || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ");
    let best = 0;
    for (const q of targetQueries) {
      const toks = normTokens(q);
      if (!toks.length) continue;
      let hits = 0;
      for (const t of toks) if (fNorm.includes(t)) hits++;
      const ratio = hits / toks.length;
      if (ratio > best) best = ratio;
    }
    return best;
  }

  function evaluateStreamForHw(s, hw) {
    const n = String(s.title || "");
    const low = n.toLowerCase();
    const is4kFile = /\b(?:2160p|4k|uhd)\b/i.test(n);
    const is1080 = /\b1080p\b/i.test(n);
    const is720 = /\b720p\b/i.test(n);
    const isHevc = /\b(?:hevc|x265|h\.?265)\b/i.test(n);
    const isHdr = /\b(?:hdr|hdr10|dv|dovi|dolby\.?vision)\b/i.test(n);
    const isCam = /\b(?:cam|camrip|kinorip|hdts|ts|telesync|tc|scr)\b/i.test(n);
    const isCzDub = /\b(?:czdab|cz\s*dab|dabing|dab)\b/i.test(n.replace(/[._-]+/g, " "));
    const isCz = isCzDub || /\b(?:cz|czech|titulky|cztit)\b/i.test(n.replace(/[._-]+/g, " "));
    const isMkv = s.source === "webshare" && !s.browserPlayable;
    const isMp4 = s.source === "hellspy" || s.source === "prehraj" || s.source === "debrid" || s.browserPlayable;

    let score = Math.round((s.matchRatio || 0.7) * 300);
    const reasons = [];
    const warnings = [];

    // Container & browser HW compatibility
    if (isMp4) {
      score += 360;
      reasons.push("MP4 pro tento prohlížeč");
    } else if (isMkv) {
      score -= 220;
      warnings.push("MKV — v prohlížeči může chybět zvuk");
    }

    // Codec & Resolution vs detected HW
    if (isHevc && !hw.canHevc) {
      score -= 260;
      warnings.push("HEVC/H.265 tento prohlížeč neumí");
    } else if (isHevc && hw.canHevc) {
      score += 30;
    }
    if (is4kFile) {
      if (hw.is4k && (!hw.mbps || hw.mbps >= 20)) { score += 140; reasons.push("4K pro tvůj displej"); }
      else { score -= 60; warnings.push(`4K na ${hw.resLabel} displeji`); }
    } else if (is1080) {
      score += 130;
      reasons.push("1080p Full HD");
    } else if (is720) {
      score += 75;
      reasons.push("720p HD");
    }
    if (isHdr && !hw.canHdr) {
      score -= 35;
      warnings.push("HDR na SDR displeji");
    }

    // Source quality (penalize KinoRip/CAM heavily)
    if (isCam) {
      score -= 200;
      warnings.push("KinoRip / CAM (nižší kvalita)");
    } else if (/\b(?:bluray|bdrip|web-?dl|webrip|remux)\b/i.test(n)) {
      score += 110;
      reasons.push("Čistý BluRay/WEB-DL");
    }

    // Language priority
    if (isCzDub) { score += 240; reasons.push("🇨🇿 CZ dabing"); }
    else if (isCz) { score += 150; reasons.push("🇨🇿 CZ"); }

    // Availability without login
    if (s.source === "debrid") { score += 160; reasons.push("🚀 Debrid"); }
    else if ((s.source === "hellspy" || s.source === "prehraj") && !state.wsToken) { score += 140; reasons.push("🆓 Zdarma hned"); }
    else if (s.source === "hellspy" || s.source === "prehraj") { score += 60; reasons.push("🆓 Zdarma"); }

    // Reasonable file size bonus (avoid giant 40GB+ remuxes in browser)
    if (s.size && s.size > 18 * 1024 ** 3 && !hw.is4k) {
      score -= 120;
      warnings.push("Velký soubor (>18 GB)");
    }

    const hwVerdict = warnings.length
      ? `⚠️ ${warnings[0]}`
      : `✅ Ideální pro toto zařízení${reasons.length ? ` (${reasons.slice(0, 3).join(" • ")})` : ""}`;
    return { ...s, hwScore: score, hwVerdict, hwReasons: reasons, hwWarnings: warnings, isCam };
  }

  async function hellspySearchDirect(q) {
    try {
      const r = await fetch(`https://api.hellspy.to/gw/search?query=${encodeURIComponent(q)}&offset=0&limit=24`);
      if (!r.ok) throw new Error("hs");
      const raw = (await r.json())?.items || [];
      return {
        items: raw.filter((x) => x && x.id && x.fileHash && x.title).map((x) => {
          const size = Number(x.size || 0), dur = Number(x.duration || 0);
          const title = String(x.title).replace(/\+/g, " ").replace(/\s+/g, " ").trim();
          return {
            id: String(x.id), hash: String(x.fileHash), title, size,
            sizeLabel: size >= 1024 ** 3 ? `${(size / 1024 ** 3).toFixed(2)} GB` : `${Math.max(1, Math.round(size / 1024 ** 2))} MB`,
            duration: dur > 0 ? `${Math.round(dur / 60)} min` : "",
            tags: [/\b(?:2160p|4k)\b/i.test(title) ? "4K" : /\b1080p\b/i.test(title) ? "1080p" : /\b720p\b/i.test(title) ? "720p" : "", /\b(?:cz|czdab|dabing)\b/i.test(title) ? "🇨🇿 CZ" : ""].filter(Boolean),
          };
        }),
      };
    } catch {
      return apiGet(`/api/hellspy/search?q=${encodeURIComponent(q)}`).catch(() => ({ items: [] }));
    }
  }

  async function hellspyResolveDirect(id, hash) {
    try {
      const r = await fetch(`https://api.hellspy.to/gw/video/${encodeURIComponent(id)}/${encodeURIComponent(hash)}`);
      if (!r.ok) throw new Error("hs");
      const data = await r.json();
      const conv = data?.conversions || {};
      const qualities = Object.keys(conv).filter((k) => typeof conv[k] === "string" && conv[k].startsWith("http")).sort((a, b) => Number(b) - Number(a));
      if (!qualities.length) throw new Error("Pro toto Hellspy video není dostupný přímý stream.");
      const bestQ = qualities[0];
      const subs = (Array.isArray(data?.subtitles) ? data.subtitles : [])
        .filter((s) => s && s.url && String(s.url).startsWith("http"))
        .slice(0, 6)
        .map((s, idx) => ({ id: `hs_sub_${idx}`, lang: String(s.lang || "cs").slice(0, 2).toLowerCase(), label: s.label || `Titulky #${idx + 1}`, vtt_url: `/api/subtitles/vtt?url=${encodeURIComponent(s.url)}` }));
      return { quality: `${bestQ}p`, stream_url: conv[bestQ], subtitles: subs };
    } catch {
      return apiGet(`/api/hellspy/resolve?id=${encodeURIComponent(id)}&hash=${encodeURIComponent(hash)}`);
    }
  }

  async function apiPost(path, body) {
    const r = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || `HTTP ${r.status}`);
    return data;
  }

  // -------------------------------------------------------------------------
  // Smart TV D-Pad Spatial Navigation (Samsung Tizen, LG webOS, VIDAA, Keyboard)
  // -------------------------------------------------------------------------
  function getFocusable(root) {
    return Array.from(
      root.querySelectorAll('button:not([disabled]):not(.hidden):not([tabindex="-1"]), a[href]:not([tabindex="-1"]), input:not([disabled]):not([tabindex="-1"]), select:not([disabled]):not([tabindex="-1"]), [tabindex="0"]')
    ).filter((el) => {
      const r = el.getBoundingClientRect();
      if (r.width <= 2 || r.height <= 2 || getComputedStyle(el).visibility === "hidden") return false;
      const scroller = el.closest(".stage-body, .modal-body, .epg-channels, .epg-schedule");
      if (scroller && !scroller.contains(document.activeElement)) {
        const sr = scroller.getBoundingClientRect();
        if (r.bottom <= sr.top + 4 || r.top >= sr.bottom - 4) return false;
      }
      return true;
    });
  }

  function activeContainer() {
    const vr = $("vrCinemaOverlay");
    if (vr && !vr.classList.contains("hidden")) return vr;
    if (!$("modalBackdrop").classList.contains("hidden")) return $("modalCard");
    if (!$("videoOverlay").classList.contains("hidden")) return $("videoOverlay");
    if (!$("readerOverlay").classList.contains("hidden")) return $("readerOverlay");
    return document.body;
  }

  function moveFocus(dir) {
    const root = activeContainer();
    const items = getFocusable(root);
    if (!items.length) return;
    const cur = document.activeElement;
    if (!cur || !items.includes(cur)) { items[0].focus(); return; }
    const cr = cur.getBoundingClientRect();
    const cx = cr.left + cr.width / 2, cy = cr.top + cr.height / 2;
    let best = null, bestScore = Infinity;
    for (const el of items) {
      if (el === cur) continue;
      const r = el.getBoundingClientRect();
      const dx = r.left + r.width / 2 - cx, dy = r.top + r.height / 2 - cy;
      if (dir === "left" && dx >= -6) continue;
      if (dir === "right" && dx <= 6) continue;
      if (dir === "up" && dy >= -6) continue;
      if (dir === "down" && dy <= 6) continue;
      const primary = dir === "left" || dir === "right" ? Math.abs(dx) : Math.abs(dy);
      const secondary = dir === "left" || dir === "right" ? Math.abs(dy) : Math.abs(dx);
      const score = primary + secondary * 2.4;
      if (score < bestScore) { bestScore = score; best = el; }
    }
    if (best) {
      best.focus({ preventScroll: true });
      best.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
    }
  }

  // Focus-activated smooth marquee for truncated titles in cards & list buttons
  document.addEventListener("focusin", (e) => {
    document.querySelectorAll(".is-marquee-active").forEach((el) => {
      el.classList.remove("is-marquee-active");
      el.style.removeProperty("--marquee-x");
    });
    const host = e.target?.closest?.(".card, .list-item, .nav-btn, .btn");
    if (!host) return;
    host.querySelectorAll("strong").forEach((el) => {
      if (el.scrollWidth - el.clientWidth > 2) {
        if (!el.querySelector(".kek-mq-inner")) {
          const span = document.createElement("span");
          span.className = "kek-mq-inner";
          span.textContent = el.textContent || "";
          el.textContent = "";
          el.appendChild(span);
        }
        const diff = el.scrollWidth - el.clientWidth;
        if (diff > 2) {
          el.style.setProperty("--marquee-x", `-${diff + 10}px`);
          el.classList.add("is-marquee-active");
        }
      }
    });
  });

  document.addEventListener("keydown", (e) => {
    const key = e.key, code = e.keyCode || e.which;
    const ae = document.activeElement;
    const isInput = ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName);
    const isSelect = ae && ae.tagName === "SELECT";
    if (key === "Escape" || code === 10009 || code === 461 || (key === "Backspace" && !isInput)) {
      const vr = $("vrCinemaOverlay");
      if (vr && !vr.classList.contains("hidden")) {
        e.preventDefault();
        const vrClose = vr.querySelector("#vrCloseBtn, .vr-close-btn, button");
        if (vrClose) vrClose.click();
        else vr.classList.add("hidden");
        return;
      }
      if (!$("modalBackdrop").classList.contains("hidden")) { e.preventDefault(); closeModal(); return; }
      if (!$("videoOverlay").classList.contains("hidden")) { e.preventDefault(); closeVideo(); return; }
      if (!$("readerOverlay").classList.contains("hidden")) { e.preventDefault(); closeReader(); return; }
      return;
    }
    if (key === "Enter" && ae && ae.tagName === "INPUT" && ae.type === "checkbox") {
      e.preventDefault();
      ae.checked = !ae.checked;
      ae.dispatchEvent(new Event("change", { bubbles: true }));
      return;
    }
    if (key === "Tab") {
      const root = activeContainer();
      if (root !== document.body) {
        const items = getFocusable(root);
        if (items.length) {
          const idx = items.indexOf(ae);
          const next = e.shiftKey
            ? items[(idx <= 0 ? items.length - 1 : idx - 1)]
            : items[(idx < 0 || idx >= items.length - 1 ? 0 : idx + 1)];
          e.preventDefault();
          next.focus();
          return;
        }
      }
    }
    if (!$("readerOverlay").classList.contains("hidden") && !isInput && ae === $("readerPaper")) {
      if (key === "ArrowRight") { e.preventDefault(); turnReaderPage(1); return; }
      if (key === "ArrowLeft") { e.preventDefault(); turnReaderPage(-1); return; }
    }
    if (isInput && (key === "ArrowLeft" || key === "ArrowRight")) return;
    if (isSelect && (key === "ArrowUp" || key === "ArrowDown")) return;
    if (key === "ArrowLeft") { e.preventDefault(); moveFocus("left"); }
    else if (key === "ArrowRight") { e.preventDefault(); moveFocus("right"); }
    else if (key === "ArrowUp") { e.preventDefault(); moveFocus("up"); }
    else if (key === "ArrowDown") { e.preventDefault(); moveFocus("down"); }
  });

  // -------------------------------------------------------------------------
  // Modal, Video Player (HLS + Subtitles) & Audio Dock
  // -------------------------------------------------------------------------
  let _lastFocusedBeforeModal = null;
  function openModal(title, html) {
    if ($("modalBackdrop").classList.contains("hidden")) {
      _lastFocusedBeforeModal = document.activeElement;
    }
    $("modalTitle").textContent = title;
    $("modalBody").innerHTML = html;
    $("modalBackdrop").classList.remove("hidden");
    $("modalCloseBtn").focus();
  }
  function closeModal() {
    $("modalBackdrop").classList.add("hidden");
    if (_lastFocusedBeforeModal && document.contains(_lastFocusedBeforeModal)) {
      try { _lastFocusedBeforeModal.focus(); } catch {}
    }
    _lastFocusedBeforeModal = null;
  }
  $("modalCloseBtn").onclick = closeModal;
  $("modalBackdrop").onclick = (e) => { if (e.target === $("modalBackdrop")) closeModal(); };

  let _wakeLock = null;
  let _activeVideoCtx = null;
  async function setScreenWakeLock(on) {
    try {
      if (on && navigator.wakeLock) {
        if (!_wakeLock) _wakeLock = await navigator.wakeLock.request("screen");
      } else if (!on && _wakeLock) {
        await _wakeLock.release();
        _wakeLock = null;
      }
    } catch {}
  }
  function fmtSec(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
    const p2 = (n) => String(n).padStart(2, "0");
    return h > 0 ? `${h}:${p2(m)}:${p2(r)}` : `${p2(m)}:${p2(r)}`;
  }

  function destroyHls() { if (state.hls) { try { state.hls.destroy(); } catch {} state.hls = null; } }
  function closeVideo() {
    window.KekTizenAvPlay?.close();
    setScreenWakeLock(false);
    _activeVideoCtx = null;
    destroyHls();
    const v = $("videoEl");
    v.pause();
    v.innerHTML = "";
    v.removeAttribute("src");
    v.load();
    $("videoOverlay").classList.add("hidden");
  }

  // Survive screensaver / TV standby / tab switch: NEVER close videoOverlay!
  document.addEventListener("visibilitychange", () => {
    if (!$("videoOverlay") || $("videoOverlay").classList.contains("hidden") || !_activeVideoCtx) return;
    const v = $("videoEl");
    if (document.visibilityState === "hidden") {
      if (v.currentTime > 2) _activeVideoCtx.lastTime = v.currentTime;
      setScreenWakeLock(false);
    } else if (document.visibilityState === "visible") {
      if (!v.paused) setScreenWakeLock(true);
      const t = _activeVideoCtx.lastTime || v.currentTime || 0;
      if (v.paused || v.error || v.readyState < 2) {
        const st = $("videoStatus");
        st.innerHTML = `<button class="btn btn-primary" id="wakeResumeBtn" tabindex="0">▶ Pokračovat${t > 3 ? ` od ${fmtSec(t)}` : ""}</button>`;
        st.classList.remove("hidden");
        $("wakeResumeBtn").onclick = () => {
          st.classList.add("hidden");
          if (v.error || v.readyState === 0) {
            openVideoStream({ ..._activeVideoCtx, resumeAt: t });
          } else {
            if (t > 2 && Math.abs(v.currentTime - t) > 3) { try { v.currentTime = t; } catch {} }
            v.play().catch(() => openVideoStream({ ..._activeVideoCtx, resumeAt: t }));
          }
        };
        $("wakeResumeBtn").focus();
      }
    }
  });

  function openVideoStream({ title, subtitle = "", url, fallbackUrl = "", channelIdx = -1, subtitles = [], resumeAt = 0 }) {
    closeAudio();
    destroyHls();
    state.activeVideoIdx = channelIdx;
    _activeVideoCtx = { title, subtitle, url, fallbackUrl, channelIdx, subtitles, lastTime: resumeAt || 0 };
    $("videoTitle").textContent = title;
    $("videoSub").textContent = subtitle;
    $("videoPrevChBtn").classList.toggle("hidden", channelIdx < 0);
    $("videoNextChBtn").classList.toggle("hidden", channelIdx < 0);
    const subSel = $("videoSubSelect");
    subSel.classList.toggle("hidden", !subtitles.length);
    subSel.innerHTML = `<option value="">Titulky: Vyp</option>` + subtitles.map((s, i) => `<option value="${i}">${esc(s.label)}</option>`).join("");

    $("videoStatus").textContent = resumeAt > 3 ? `Obnovuji přehrávání od ${fmtSec(resumeAt)}…` : "Načítám stream…";
    $("videoStatus").classList.remove("hidden");
    $("videoOverlay").classList.remove("hidden");
    $("videoCloseBtn").focus();

    const v = $("videoEl");
    v.innerHTML = "";
    subtitles.forEach((s, idx) => {
      const tr = document.createElement("track");
      tr.kind = "subtitles";
      tr.label = s.label;
      tr.srclang = s.lang;
      tr.src = s.vtt_url;
      if (idx === 0 && s.lang === "cs") tr.default = true;
      v.appendChild(tr);
    });
    if (subtitles.length && subtitles[0].lang === "cs") subSel.value = "0";
    subSel.onchange = () => {
      for (let i = 0; i < v.textTracks.length; i++) {
        v.textTracks[i].mode = subSel.value === String(i) ? "showing" : "disabled";
      }
    };
    v.onplay = () => { setScreenWakeLock(true); $("videoStatus").classList.add("hidden"); };
    v.onpause = () => {
      setScreenWakeLock(false);
      if (_activeVideoCtx && v.currentTime > 2) _activeVideoCtx.lastTime = v.currentTime;
    };
    v.ontimeupdate = () => {
      if (_activeVideoCtx && v.currentTime > 2) _activeVideoCtx.lastTime = v.currentTime;
    };

    let triedFallback = false;
    const seekResume = () => {
      if (resumeAt > 3 && channelIdx < 0) {
        try { v.currentTime = resumeAt; } catch {}
      }
    };
    const attach = (src) => {
      destroyHls();
      const isHls = src.includes(".m3u8") || src.includes("/api/hls-proxy");
      if (isHls && window.Hls && window.Hls.isSupported()) {
        const hls = new window.Hls({ enableWorker: true });
        state.hls = hls;
        hls.loadSource(src);
        hls.attachMedia(v);
        hls.on(window.Hls.Events.MANIFEST_PARSED, () => { seekResume(); $("videoStatus").classList.add("hidden"); v.play().catch(() => {}); });
        hls.on(window.Hls.Events.ERROR, (_ev, data) => {
          if (data.fatal) {
            if (!triedFallback && fallbackUrl && src !== fallbackUrl) { triedFallback = true; attach(fallbackUrl); }
            else {
              const t = _activeVideoCtx?.lastTime || 0;
              $("videoStatus").innerHTML = `<button class="btn btn-primary" id="errResumeBtn" tabindex="0">🔄 Obnovit stream${t > 3 ? ` od ${fmtSec(t)}` : ""}</button>`;
              $("videoStatus").classList.remove("hidden");
              $("errResumeBtn").onclick = () => openVideoStream({ ..._activeVideoCtx, resumeAt: t });
            }
          }
        });
      } else {
        v.src = src;
        v.onloadeddata = () => { seekResume(); $("videoStatus").classList.add("hidden"); };
        v.onerror = () => {
          if (!triedFallback && fallbackUrl && src !== fallbackUrl) { triedFallback = true; attach(fallbackUrl); }
          else $("videoStatus").textContent = "Tento formát videa prohlížeč TV nepodporuje — zkuste MP4 verzi nebo nativní Android TV appku.";
        };
        v.play().catch(() => {});
      }
    };
    attach(url);
  }

  function playAudio(title, sub, url) {
    $("audioTitle").textContent = title;
    $("audioSub").textContent = sub;
    $("audioDock").classList.remove("hidden");
    $("audioEl").src = url;
    $("audioEl").play().catch(() => {});
  }
  function closeAudio() {
    $("audioEl").pause();
    $("audioEl").removeAttribute("src");
    $("audioDock").classList.add("hidden");
  }

  // -------------------------------------------------------------------------
  // Left Rail & Profile Switcher (Unified 1:1 with Android TV!)
  // -------------------------------------------------------------------------
  function renderRail() {
    const prof = activeProfile();
    $("railAvatar").textContent = (prof.name || "K")[0].toUpperCase();
    $("railAvatar").style.background = prof.color || "#6366f1";
    $("railProfileName").textContent = prof.name;
    $("railModeSub").textContent = state.kids ? "👶 Dětský režim" : "Web TV • bez NASu";
    const kb = $("kidsToggleBtn");
    kb.textContent = state.kids ? "👶 Dětský režim: ZAP" : "👶 Dětský režim: VYP";
    kb.classList.toggle("on", state.kids);

    const tabs = state.kids ? KIDS_TABS : ADULT_TABS;
    if (!tabs.some((t) => t.id === state.tab)) state.tab = tabs[0].id;
    const favCount = getFavorites().length;
    const favShortcut = !state.kids
      ? `<button class="rail-btn ${state.tab === "my" && state.myFocusFavs ? "active" : ""}" id="railFavBtn" data-fav-shortcut="1" tabindex="0" style="margin-bottom:6px;background:rgba(244,63,94,.12);border:1px solid rgba(244,63,94,.32);"><span>❤️</span><em>Oblíbené${favCount ? ` (${favCount})` : ""}</em></button>`
      : "";
    $("railNav").innerHTML = favShortcut + tabs
      .map((t) => `<button class="rail-btn ${t.id === state.tab && !(t.id === "my" && state.myFocusFavs) ? "active" : ""}" data-tab="${t.id}" tabindex="0"><span>${t.icon}</span><em>${esc(t.label)}</em></button>`)
      .join("");
    if ($("railFavBtn")) {
      $("railFavBtn").onclick = () => { state.myFocusFavs = true; switchTab("my"); };
    }
    $("railNav").querySelectorAll(".rail-btn[data-tab]").forEach((b) => { b.onclick = () => { state.myFocusFavs = false; switchTab(b.dataset.tab); }; });
  }

  function openProfilePicker(manageMode = false) {
    if (manageMode) {
      openModal("✏️ Správa vlastních profilů", `
        <p style="color:#94a3b8;margin-top:0;">Přejmenuj výchozí šablonu podle své rodiny, změň barvu, přidej další členy nebo smaž nepotřebné profily. Vše zůstává <strong>jen v tomto zařízení</strong>.</p>
        <div class="list-stack" style="margin-bottom:14px;">
          ${state.profiles.map((p) => `
            <div class="list-item" style="flex-wrap:wrap;gap:8px;cursor:default;" data-edit-row="${esc(p.id)}">
              <button class="profile-avatar" type="button" data-color-btn="${esc(p.id)}" title="Změnit barvu" tabindex="0" style="background:${esc(p.color)};width:36px;height:36px;font-size:15px;border:none;cursor:pointer;">${esc((p.name || "?")[0].toUpperCase())}</button>
              <input class="input" data-name-inp="${esc(p.id)}" value="${esc(p.name)}" maxlength="28" style="flex:1;min-width:130px;padding:7px 10px;" />
              <label style="display:flex;align-items:center;gap:6px;font-size:13px;color:#cbd5e1;cursor:pointer;">
                <input type="checkbox" data-kids-chk="${esc(p.id)}" ${p.kids ? "checked" : ""} /> 👶 Dětský
              </label>
              <button class="btn btn-primary" type="button" data-save-prof="${esc(p.id)}" tabindex="0">💾</button>
              <button class="btn btn-secondary" type="button" data-del-prof="${esc(p.id)}" title="Smazat profil" tabindex="0">🗑️</button>
            </div>`).join("")}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:space-between;">
          <button class="btn btn-secondary" type="button" id="profResetTemplateBtn" tabindex="0">🔄 Čistá šablona</button>
          <button class="btn btn-primary" type="button" id="profManageDoneBtn" tabindex="0">← Hotovo</button>
        </div>
      `);

      $("modalBody").querySelectorAll("[data-color-btn]").forEach((btn) => {
        btn.onclick = () => {
          const p = state.profiles.find((x) => x.id === btn.dataset.colorBtn);
          if (!p) return;
          const idx = PROFILE_COLORS.indexOf(p.color);
          p.color = PROFILE_COLORS[(idx + 1) % PROFILE_COLORS.length];
          saveJson("kek_w_profiles", state.profiles);
          btn.style.background = p.color;
          renderRail();
        };
      });

      $("modalBody").querySelectorAll("[data-save-prof]").forEach((btn) => {
        btn.onclick = () => {
          const id = btn.dataset.saveProf;
          const p = state.profiles.find((x) => x.id === id);
          if (!p) return;
          const newName = ($("modalBody").querySelector(`[data-name-inp="${id}"]`)?.value || "").trim();
          const newKids = !!$("modalBody").querySelector(`[data-kids-chk="${id}"]`)?.checked;
          if (!newName) { showToast("Zadej název profilu."); return; }
          const adultCount = state.profiles.filter((x) => !x.kids && x.id !== id).length + (newKids ? 0 : 1);
          if (adultCount < 1) { showToast("Musí zůstat alespoň jeden dospělý profil."); return; }
          p.name = newName;
          p.kids = newKids;
          saveJson("kek_w_profiles", state.profiles);
          if (state.profileId === id) {
            state.kids = newKids;
            localStorage.setItem("kek_w_kids", state.kids ? "1" : "0");
          }
          renderRail();
          showToast(`✅ Profil „${p.name}“ uložen.`);
          openProfilePicker(true);
        };
      });

      $("modalBody").querySelectorAll("[data-del-prof]").forEach((btn) => {
        btn.onclick = () => {
          const id = btn.dataset.delProf;
          const target = state.profiles.find((x) => x.id === id);
          if (!target) return;
          const remainingAdults = state.profiles.filter((x) => x.id !== id && !x.kids);
          if (!remainingAdults.length) { showToast("Nelze smazat poslední dospělý profil."); return; }
          if (!confirm(`Smazat profil „${target.name}“ včetně jeho uložené knihovny v tomto prohlížeči?`)) return;
          state.profiles = state.profiles.filter((x) => x.id !== id);
          saveJson("kek_w_profiles", state.profiles);
          ["favs", "hist", "stars", "books"].forEach((s) => localStorage.removeItem(`kek_w_p_${id}_${s}`));
          if (state.profileId === id) {
            state.profileId = state.profiles[0].id;
            state.kids = !!state.profiles[0].kids;
            localStorage.setItem("kek_w_profile_id", state.profileId);
            localStorage.setItem("kek_w_kids", state.kids ? "1" : "0");
          }
          renderRail();
          showToast(`🗑️ Profil „${target.name}“ smazán.`);
          openProfilePicker(true);
        };
      });

      $("profResetTemplateBtn").onclick = () => {
        if (!confirm("Obnovit čistou výchozí šablonu (Hlavní profil + Děti)?")) return;
        state.profiles = DEFAULT_PROFILES.map((p) => ({ ...p }));
        state.profileId = state.profiles[0].id;
        state.kids = false;
        saveJson("kek_w_profiles", state.profiles);
        localStorage.setItem("kek_w_profile_id", state.profileId);
        localStorage.setItem("kek_w_kids", "0");
        renderRail();
        showToast("🔄 Obnovena čistá šablona profilů.");
        openProfilePicker(false);
      };
      $("profManageDoneBtn").onclick = () => openProfilePicker(false);
      return;
    }

    openModal("👨‍👩‍👧 Profily (uloženo jen u tebe)", `
      <p style="color:#94a3b8;margin-top:0;">Každý profil má vlastní rozkoukané filmy, oblíbené, rozečtené knihy i dětské hvězdičky — uloženo výhradně v tomto prohlížeči.</p>
      <div class="list-stack" style="margin-bottom:14px;">
        ${state.profiles.map((p) => `
          <button class="list-item" data-pick-prof="${esc(p.id)}" tabindex="0">
            <div style="display:flex;align-items:center;gap:12px;">
              <span class="profile-avatar" style="background:${esc(p.color)};width:34px;height:34px;font-size:14px;">${esc((p.name || "?")[0].toUpperCase())}</span>
              <div><strong>${esc(p.name)}</strong><small style="display:block;color:#94a3b8;">${p.kids ? "👶 Dětský profil" : "👤 Dospělý profil"}</small></div>
            </div>
            <span class="q-tag">${p.id === state.profileId ? "Aktivní" : "Přepnout"}</span>
          </button>`).join("")}
      </div>
      <form id="addProfForm" class="search-row" style="margin-bottom:12px;flex-wrap:wrap;">
        <input class="input" id="newProfName" placeholder="Přidat vlastní profil (např. Máma, Táta, Matěj)…" required />
        <label style="display:flex;align-items:center;gap:6px;font-size:13px;color:#cbd5e1;padding:0 6px;cursor:pointer;">
          <input type="checkbox" id="newProfKids" /> 👶 Dětský
        </label>
        <button class="btn btn-primary" type="submit" tabindex="0">+ Přidat</button>
      </form>
      <div style="display:flex;justify-content:flex-end;">
        <button class="btn btn-secondary" type="button" id="openManageProfBtn" tabindex="0">✏️ Přejmenovat / upravit profily</button>
      </div>
    `);
    $("modalBody").querySelectorAll("[data-pick-prof]").forEach((b) => {
      b.onclick = () => {
        const chosen = state.profiles.find((p) => p.id === b.dataset.pickProf);
        if (!chosen) return;
        if (state.kids && !chosen.kids) {
          const entered = prompt("Zadej rodičovský PIN pro opuštění Dětského režimu:");
          if (entered !== state.pin) { showToast("Nesprávný PIN."); return; }
        }
        state.profileId = chosen.id;
        state.kids = !!chosen.kids;
        localStorage.setItem("kek_w_profile_id", chosen.id);
        localStorage.setItem("kek_w_kids", state.kids ? "1" : "0");
        closeModal();
        renderRail();
        switchTab("home");
      };
    });
    $("addProfForm").onsubmit = (e) => {
      e.preventDefault();
      const name = $("newProfName").value.trim();
      const kids = !!$("newProfKids").checked;
      if (!name) return;
      const id = "p_" + Date.now();
      const color = PROFILE_COLORS[state.profiles.length % PROFILE_COLORS.length];
      state.profiles.push({ id, name, color, kids });
      saveJson("kek_w_profiles", state.profiles);
      showToast(`✅ Profil „${name}“ přidán.`);
      openProfilePicker(false);
    };
    $("openManageProfBtn").onclick = () => {
      if (state.kids) {
        const entered = prompt("Zadej rodičovský PIN pro správu profilů:");
        if (entered !== state.pin) { showToast("Nesprávný PIN."); return; }
      }
      openProfilePicker(true);
    };
  }
  $("railProfileBtn").onclick = () => openProfilePicker(false);

  function exportUserBackup() {
    const profileData = {};
    for (const p of state.profiles) {
      profileData[p.id] = {
        favs: loadJson(`kek_w_p_${p.id}_favs`, []),
        hist: loadJson(`kek_w_p_${p.id}_hist`, []),
        books: loadJson(`kek_w_p_${p.id}_books`, []),
        stars: Number(localStorage.getItem(`kek_w_p_${p.id}_stars`) || "0"),
      };
    }
    const payload = {
      app: "KEK Cinema Web TV",
      schema: 1,
      exportedAt: new Date().toISOString(),
      profiles: state.profiles,
      profileId: state.profileId,
      customM3u: state.customM3u,
      profileData,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `kek-cinema-zaloha-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    showToast("⬇️ Záloha profilů stažena (bez Webshare hesla).");
  }

  async function importUserBackup(file) {
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data?.profiles) || !data.profiles.length) throw new Error("Soubor neobsahuje platné profily.");
      const cleanProfiles = data.profiles
        .filter((p) => p && typeof p.id === "string" && typeof p.name === "string" && p.name.trim())
        .slice(0, 12)
        .map((p, idx) => ({
          id: p.id.slice(0, 40),
          name: p.name.trim().slice(0, 28),
          color: /^#[0-9a-f]{6}$/i.test(p.color || "") ? p.color : PROFILE_COLORS[idx % PROFILE_COLORS.length],
          kids: !!p.kids,
        }));
      if (!cleanProfiles.length) throw new Error("Žádný platný profil v záloze.");
      state.profiles = cleanProfiles;
      saveJson("kek_w_profiles", cleanProfiles);
      if (Array.isArray(data.customM3u)) {
        state.customM3u = data.customM3u.filter((m) => m && m.name && String(m.stream_url || "").startsWith("http")).slice(0, 50);
        saveJson("kek_w_m3u", state.customM3u);
      }
      if (data.profileData && typeof data.profileData === "object") {
        for (const p of cleanProfiles) {
          const pd = data.profileData[p.id];
          if (!pd || typeof pd !== "object") continue;
          if (Array.isArray(pd.favs)) saveJson(`kek_w_p_${p.id}_favs`, pd.favs.slice(0, 60));
          if (Array.isArray(pd.hist)) saveJson(`kek_w_p_${p.id}_hist`, pd.hist.slice(0, 24));
          if (Array.isArray(pd.books)) saveJson(`kek_w_p_${p.id}_books`, pd.books.slice(0, 20));
          if (typeof pd.stars === "number") localStorage.setItem(`kek_w_p_${p.id}_stars`, String(Math.max(0, Math.floor(pd.stars))));
        }
      }
      state.profileId = cleanProfiles.some((p) => p.id === data.profileId) ? data.profileId : cleanProfiles[0].id;
      state.kids = !!activeProfile().kids;
      localStorage.setItem("kek_w_profile_id", state.profileId);
      localStorage.setItem("kek_w_kids", state.kids ? "1" : "0");
      renderRail();
      showToast(`✅ Obnoveno ${cleanProfiles.length} profilů ze zálohy!`);
      renderSystem();
    } catch (err) {
      showToast(`Chyba importu: ${err.message}`, 4500);
    }
  }

  // -------------------------------------------------------------------------
  // TAB 0: 🏠 Domů / ✨ Pohádky (Netflix Hero + Horizontal Rails + Sagas!)
  // -------------------------------------------------------------------------
  function posterCardHtml(it, rank = 0, searchQuery = "") {
    return `
      <button class="card poster-card" data-open-id="${esc(it.id)}" data-open-type="${esc(it.type || "movie")}" data-open-title="${esc(it.title)}" data-open-year="${esc(it.year || "")}" data-open-poster="${esc(it.poster || "")}" data-open-query="${esc(searchQuery)}" tabindex="0">
        ${rank ? `<span class="rank-badge">#${rank}</span>` : ""}
        ${it.poster ? `<img class="poster-img" src="${esc(it.poster)}" alt="${esc(it.title)}" loading="lazy" />` : `<div class="poster-img"></div>`}
        <div class="poster-info">
          <strong>${esc(it.title)}</strong>
          <small>${esc([it.year, it.rating ? `⭐ ${it.rating}` : ""].filter(Boolean).join(" • "))}</small>
        </div>
      </button>`;
  }

  function wirePosterCards(root) {
    root.querySelectorAll("[data-open-id]").forEach((b) => {
      b.onclick = () => openTitleDetail({
        id: b.dataset.openId,
        type: b.dataset.openType,
        title: b.dataset.openTitle,
        year: b.dataset.openYear,
        poster: b.dataset.openPoster,
        searchQuery: b.dataset.openQuery || "",
      });
    });
  }

  async function renderHome() {
    $("stageTitle").textContent = state.kids ? "✨ Pohádky & Rodinné filmy" : "🏠 Domů — KEK Cinema";
    $("stageBadge").textContent = state.kids ? "Bezpečný dětský výběr" : "Filmy • Seriály • Ságy";
    $("stageActions").innerHTML = `
      <button class="btn btn-secondary" id="homeQuickTv" tabindex="0">📺 Živá TV</button>
      <button class="btn btn-secondary" id="homeQuickBooks" tabindex="0">📚 Knihy</button>
    `;
    $("homeQuickTv").onclick = () => switchTab("livetv");
    $("homeQuickBooks").onclick = () => switchTab("books");
    $("stageBody").innerHTML = `<div class="loading">Připravuji výběr pro ${esc(activeProfile().name)}…</div>`;

    try {
      const [topMovies, topSeries, familyMovies] = await Promise.all([
        apiGet(`/api/discover?type=movie&genre=${state.kids ? "Animation" : ""}`),
        apiGet(`/api/discover?type=series&genre=${state.kids ? "Family" : ""}`),
        apiGet(`/api/discover?type=movie&genre=${state.kids ? "Family" : "Action"}`),
      ]);
      const movies = topMovies.items || [];
      const series = topSeries.items || [];
      const row3 = familyMovies.items || [];
      const hero = movies[0] || row3[0];
      const hist = getHistory();
      const favs = getFavorites();

      const heroHtml = hero ? `
        <div class="hero" style="background-image:url('${esc(hero.background || hero.poster)}')">
          <div class="hero-inner">
            <div class="hero-meta">
              <span>${state.kids ? "✨ DOPORUČENÁ POHÁDKA" : "🔥 DOPORUČUJEME DNES"}</span>
              ${hero.year ? `<span>• ${esc(hero.year)}</span>` : ""}
              ${hero.rating ? `<span>• ⭐ ${esc(hero.rating)}</span>` : ""}
            </div>
            <h2>${esc(hero.title)}</h2>
            <p>${esc(hero.description || "Otevři detail pro výběr zdroje, českých titulků nebo epizod.")}</p>
            <div class="hero-btns">
              <button class="btn btn-primary" id="heroPlayBtn" tabindex="0">▶ Přehrát / Zdroje</button>
              <button class="btn btn-secondary" id="heroFavBtn" tabindex="0">❤️ Oblíbené</button>
            </div>
          </div>
        </div>` : "";

      const histHtml = hist.length ? `
        <div class="row-section">
          <h3 class="row-title">⏱️ Pokračovat ve sledování</h3>
          <div class="h-rail">${hist.map((it) => posterCardHtml(it)).join("")}</div>
        </div>` : "";

      const favHtml = favs.length ? `
        <div class="row-section">
          <h3 class="row-title">❤️ Oblíbené (${esc(activeProfile().name)})</h3>
          <div class="h-rail">${favs.map((it) => posterCardHtml(it)).join("")}</div>
        </div>` : "";

      const sagasHtml = !state.kids ? `
        <div class="row-section">
          <h3 class="row-title">🧭 Chronologické ságy &amp; Kolekce</h3>
          <div class="chip-bar">${SAGAS.map((s) => `<button class="chip" data-saga-q="${esc(s.q)}" tabindex="0">${esc(s.title)}</button>`).join("")}</div>
        </div>` : "";

      $("stageBody").innerHTML = `
        <div style="margin-bottom:14px;padding:12px;border-radius:14px;background:rgba(15,23,42,.65);border:1px solid rgba(148,163,184,.18);">
          <form class="search-row" id="homeSrForm" style="margin-bottom:8px;">
            <input class="input" id="homeSrInput" type="search" placeholder="🔍 Hledat filmy, seriály, Hellspy, Přehraj.to, Webshare, knihy, rádia…" />
            <button class="btn btn-primary" type="submit" tabindex="0">Hledat</button>
          </form>
          <div class="chip-bar" id="homeSrScopeBar" style="margin-bottom:0;">
            <button class="chip ${state.searchScope === "movies" ? "active" : ""}" data-sc="movies" tabindex="0">🎬 Filmy &amp; Seriály</button>
            <button class="chip ${state.searchScope === "hellspy" ? "active" : ""}" data-sc="hellspy" tabindex="0">🔥 Hellspy</button>
            <button class="chip ${state.searchScope === "prehraj" ? "active" : ""}" data-sc="prehraj" tabindex="0">⚡ Přehraj.to</button>
            <button class="chip ${state.searchScope === "webshare" ? "active" : ""}" data-sc="webshare" tabindex="0">☁️ Webshare</button>
            <button class="chip ${state.searchScope === "archive" ? "active" : ""}" data-sc="archive" tabindex="0">🎞️ Archive.org</button>
            <button class="chip ${state.searchScope === "books" ? "active" : ""}" data-sc="books" tabindex="0">📚 Knihy</button>
            <button class="chip ${state.searchScope === "radios" ? "active" : ""}" data-sc="radios" tabindex="0">📻 Rádia</button>
          </div>
          <div id="homeSrResults" class="hidden" style="margin-top:12px;"></div>
        </div>
        ${heroHtml}
        ${histHtml}
        ${favHtml}
        <div class="row-section">
          <h3 class="row-title">${state.kids ? "🦄 Animované pohádky" : "🏆 TOP 10 Filmy"}</h3>
          <div class="h-rail">${movies.slice(0, 12).map((it, i) => posterCardHtml(it, i < 10 ? i + 1 : 0)).join("")}</div>
        </div>
        ${sagasHtml}
        <div class="row-section">
          <h3 class="row-title">${state.kids ? "👨‍👩‍👧 Rodinné filmy" : "💥 Akční & Dobrodružné"}</h3>
          <div class="h-rail">${row3.slice(0, 14).map((it) => posterCardHtml(it)).join("")}</div>
        </div>
        <div class="row-section">
          <h3 class="row-title">${state.kids ? "📺 Dětské seriály" : "📺 Populární seriály"}</h3>
          <div class="h-rail">${series.slice(0, 14).map((it) => posterCardHtml(it)).join("")}</div>
        </div>
      `;

      wirePosterCards($("stageBody"));
      if (hero && $("heroPlayBtn")) $("heroPlayBtn").onclick = () => openTitleDetail(hero);
      if (hero && $("heroFavBtn")) $("heroFavBtn").onclick = () => toggleFavorite(hero);
      $("stageBody").querySelectorAll("[data-saga-q]").forEach((b) => {
        b.onclick = () => {
          state.searchScope = "movies";
          if ($("homeSrInput")) {
            $("homeSrScopeBar")?.querySelectorAll(".chip").forEach((x) => x.classList.toggle("active", x.dataset.sc === "movies"));
            $("homeSrInput").value = b.dataset.sagaQ;
            $("homeSrForm").dispatchEvent(new Event("submit"));
            $("homeSrInput").scrollIntoView({ behavior: "smooth", block: "start" });
          } else {
            switchTab("search", b.dataset.sagaQ);
          }
        };
      });
      if ($("homeSrScopeBar")) {
        $("homeSrScopeBar").querySelectorAll(".chip").forEach((c) => {
          c.onclick = () => {
            state.searchScope = c.dataset.sc;
            $("homeSrScopeBar").querySelectorAll(".chip").forEach((x) => x.classList.toggle("active", x.dataset.sc === state.searchScope));
            if ($("homeSrInput").value.trim()) $("homeSrForm").dispatchEvent(new Event("submit"));
          };
        });
      }
      if ($("homeSrForm")) {
        $("homeSrForm").onsubmit = async (e) => {
          e.preventDefault();
          const q = $("homeSrInput").value.trim();
          const resBox = $("homeSrResults");
          if (!q) { resBox.classList.add("hidden"); resBox.innerHTML = ""; return; }
          resBox.classList.remove("hidden");
          await executeSearchInto(resBox, q, true);
        };
      }
    } catch (e) {
      $("stageBody").innerHTML = `<div class="empty">Chyba načtení Domů: ${esc(e.message)}</div>`;
    }
  }

  function toggleFavorite(item) {
    const favs = getFavorites();
    const exists = favs.some((x) => x.id === item.id);
    if (exists) {
      setFavorites(favs.filter((x) => x.id !== item.id));
      showToast(`Odebráno z oblíbených: ${item.title}`);
    } else {
      favs.unshift({ id: item.id, type: item.type || "movie", title: item.title, year: item.year || "", poster: item.poster || "", rating: item.rating || "" });
      setFavorites(favs);
      showToast(`❤️ Přidáno do oblíbených: ${item.title}`);
    }
  }

  // -------------------------------------------------------------------------
  // Movie / Series Detail Modal (Episodes + Webshare MP4 + ZIP Peek + CZ Subtitles)
  // -------------------------------------------------------------------------
  async function openTitleDetail(item) {
    openModal(item.title, `<div class="loading">Načítám detail, epizody, titulky a zdroje…</div>`);
    let meta = item;
    const origSearchQuery = (item.searchQuery || "").trim();
    if (/^tt\d+/i.test(item.id || "")) {
      try { meta = await apiGet(`/api/discover/meta?type=${item.type || "movie"}&id=${encodeURIComponent(item.id)}`); } catch {}
    }
    const isFav = getFavorites().some((x) => x.id === meta.id);
    const seasons = [...new Set((meta.videos || []).map((v) => v.season))].sort((a, b) => a - b);
    const primaryWsQuery = origSearchQuery && origSearchQuery.toLowerCase() !== (meta.title || "").toLowerCase()
      ? `${origSearchQuery} ${meta.year || ""}`.trim()
      : `${meta.title} ${meta.year || ""}`.trim();
    const altWsQuery = origSearchQuery && origSearchQuery.toLowerCase() !== (meta.title || "").toLowerCase()
      ? `${meta.title} ${meta.year || ""}`.trim()
      : "";

    $("modalTitle").textContent = `${origSearchQuery && origSearchQuery.toLowerCase() !== (meta.title || "").toLowerCase() ? `${origSearchQuery} — ` : ""}${meta.title}${meta.year ? ` (${meta.year})` : ""}`;
    $("modalBody").innerHTML = `
      <div style="display:flex;gap:18px;flex-wrap:wrap;margin-bottom:16px;">
        ${meta.poster ? `<img src="${esc(meta.poster)}" style="width:140px;border-radius:12px;object-fit:cover;" />` : ""}
        <div style="flex:1;min-width:240px;">
          <div style="color:#93c5fd;font-size:13px;font-weight:700;margin-bottom:6px;">
            ${esc([meta.year, meta.runtime, meta.rating ? `⭐ ${meta.rating}` : "", (meta.genres || []).slice(0, 3).join(", ")].filter(Boolean).join(" • "))}
          </div>
          <p style="margin:0 0 10px;color:#cbd5e1;font-size:13.5px;line-height:1.5;">${esc(meta.description || "Popis není k dispozici.")}</p>
          ${meta.cast?.length ? `<div style="font-size:12px;color:#94a3b8;margin-bottom:10px;">🎭 ${esc(meta.cast.join(", "))}</div>` : ""}
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-primary" id="detFavBtn" tabindex="0">${isFav ? "💔 Odebrat z oblíbených" : "❤️ Přidat do oblíbených"}</button>
            <button class="btn btn-secondary" id="detSearchWsBtn" tabindex="0">☁️ Hledat na Webshare</button>
          </div>
        </div>
      </div>
      ${seasons.length ? `
        <div style="margin-bottom:14px;padding:12px;border-radius:12px;background:rgba(15,23,42,.55);border:1px solid rgba(148,163,184,.18);">
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px;">
            <strong style="font-size:13.5px;">📺 Série &amp; díly</strong>
            <div id="detContinueEpWrap"></div>
            <div style="display:flex;gap:4px;align-items:center;">
              <button class="btn btn-secondary" type="button" id="detEpPrevBtn" title="Posunout díly doleva" style="padding:5px 9px;font-size:12px;" tabindex="0">◀</button>
              <button class="btn btn-secondary" type="button" id="detEpNextBtn" title="Posunout díly doprava" style="padding:5px 9px;font-size:12px;" tabindex="0">▶</button>
            </div>
            <input class="input" id="detEpSearch" placeholder="🔍 Najít díl (např. S02E05, 10, název…)" style="flex:1;min-width:180px;padding:6px 10px;font-size:13px;" />
          </div>
          <div class="chip-bar" id="detSeasonBar" style="margin-bottom:10px;">
            ${seasons.map((s, i) => {
              const cnt = (meta.videos || []).filter((v) => v.season === s).length;
              return `<button class="chip ${i === 0 ? "active" : ""}" data-season="${s}" tabindex="0">Série ${s} (${cnt})</button>`;
            }).join("")}
          </div>
          <div id="detEpList" style="display:flex;gap:10px;overflow-x:auto;padding:8px 6px 10px;scroll-behavior:smooth;"></div>
        </div>` : ""}
      <form id="detWsForm" class="search-row" style="margin-bottom:12px;">
        <input class="input" id="detWsInput" value="${esc(primaryWsQuery)}" placeholder="Upravit dotaz pro Webshare (např. Pelíšky CZ)…" />
        <button class="btn btn-secondary" type="submit" tabindex="0">🔍 Přehledat</button>
      </form>
      <div id="detSources"><div class="loading">Hledám dostupné zdroje na Webshare (MP4 řadím první)…</div></div>
    `;

    $("detFavBtn").onclick = () => {
      toggleFavorite(meta);
      const nowFav = getFavorites().some((x) => x.id === meta.id);
      $("detFavBtn").textContent = nowFav ? "💔 Odebrat z oblíbených" : "❤️ Přidat do oblíbených";
    };

    const loadSources = async (queryStr, subId, altQuery = "") => {
      const box = $("detSources");
      if ($("detWsInput")) $("detWsInput").value = queryStr;
      box.innerHTML = `<div class="loading">Hledám a hodnotím nejlepší streamy pro tvoje zařízení (${esc(DEVICE_HW.resLabel)})…</div>`;
      const shortQ = queryStr.replace(/\b(?:19|20)\d{2}\b/g, "").trim() || queryStr;
      const targetQueries = [shortQ, altQuery.replace(/\b(?:19|20)\d{2}\b/g, "").trim(), meta.title || ""].filter(Boolean);

      const [wsRes, hsRes, prRes, debRes, subRes] = await Promise.all([
        apiPost("/api/webshare/search", { q: queryStr, alt_q: altQuery, token: state.wsToken, category: "video" }).catch(() => ({ items: [] })),
        hellspySearchDirect(shortQ),
        apiGet(`/api/prehraj/search?q=${encodeURIComponent(shortQ)}`).catch(() => ({ items: [] })),
        state.debridKey && subId
          ? apiPost("/api/debrid/streams", { type: meta.type || "movie", id: subId, provider: state.debridProvider, api_key: state.debridKey }).catch(() => ({ streams: [] }))
          : Promise.resolve({ streams: [] }),
        subId ? apiGet(`/api/subtitles?type=${meta.type || "movie"}&id=${encodeURIComponent(subId)}`).catch(() => ({ subtitles: [] })) : Promise.resolve({ subtitles: [] }),
      ]);
      const subs = subRes.subtitles || [];

      // Unify all sources, strictly filter out unrelated titles & hard-unplayable files for this device, deduplicate, and score!
      const isSamsungAvPlay = !!(window.webapis && window.webapis.avplay);
      const isHardUnplayable = (title, extra = {}) => {
        const t = String(title || "").toLowerCase();
        if (extra.isZip || /\.(?:iso|rar|7z|zip|img|bdmv|nfo|txt|exe|apk)\b/i.test(t)) return true;
        if (/\b(?:password|heslo|protected)\b/i.test(t)) return true;
        if (/\b(?:2160p|4k|uhd)\b/i.test(t) && !DEVICE_HW.is1080p && !DEVICE_HW.is4k) return true;
        if (!isSamsungAvPlay && /\b(?:hevc|x265|h\.?265)\b/i.test(t) && !DEVICE_HW.canHevc) return true;
        if (!isSamsungAvPlay && /\bav1\b/i.test(t) && !DEVICE_HW.canAv1) return true;
        return false;
      };
      const unified = [];
      let hiddenCount = 0;
      for (const d of debRes.streams || []) {
        const fullTitle = `${d.name} — ${d.title}`;
        if (isHardUnplayable(fullTitle)) { hiddenCount++; continue; }
        unified.push({ source: "debrid", key: `deb_${d.url}`, title: fullTitle, url: d.url, subLabel: state.debridProvider.toUpperCase(), tags: d.tags || [], matchRatio: 1.0, browserPlayable: true });
      }
      for (const h of hsRes.items || []) {
        const mr = titleMatchRatio(h.title, targetQueries);
        if (mr < 0.5) continue;
        if (isHardUnplayable(h.title)) { hiddenCount++; continue; }
        unified.push({ source: "hellspy", key: `hs_${h.size}_${h.duration}`, id: h.id, hash: h.hash, title: h.title, size: h.size, sizeLabel: h.sizeLabel, duration: h.duration, tags: h.tags || [], matchRatio: mr, browserPlayable: true });
      }
      for (const p of prRes.items || []) {
        const mr = titleMatchRatio(p.title, targetQueries);
        if (mr < 0.5) continue;
        if (isHardUnplayable(p.title)) { hiddenCount++; continue; }
        unified.push({ source: "prehraj", key: `pr_${normTokens(p.title).join("_")}`, path: p.path, title: p.title, tags: p.tags || [], matchRatio: mr, browserPlayable: true });
      }
      for (const f of wsRes.items || []) {
        const mr = titleMatchRatio(f.name, targetQueries);
        if (mr < 0.5) continue;
        if (isHardUnplayable(f.name, { isZip: f.isZip })) { hiddenCount++; continue; }
        unified.push({ source: "webshare", key: `ws_${f.size}_${f.browserPlayable}`, ident: f.ident, title: f.name, size: f.size, sizeLabel: f.sizeLabel, isZip: f.isZip, browserPlayable: f.browserPlayable, tags: f.tags || [], matchRatio: mr });
      }

      // Deduplicate identical files (e.g. 6 identical Hellspy 5.98 GB copies -> keep cleanest 1)
      const dedupMap = new Map();
      for (const item of unified) {
        const ev = evaluateStreamForHw(item, DEVICE_HW);
        const prev = dedupMap.get(ev.key);
        if (!prev || ev.hwScore > prev.hwScore) dedupMap.set(ev.key, ev);
      }
      const ranked = Array.from(dedupMap.values()).sort((a, b) => b.hwScore - a.hwScore);

      if (!ranked.length) {
        box.innerHTML = `
          <div style="font-size:12px;color:#94a3b8;margin-bottom:8px;">${esc(DEVICE_HW.summary)}</div>
          <div class="empty">Pro „${esc(queryStr)}“ nebyly nalezeny žádné odpovídající streamy (nesouvisející výsledky byly odfiltrovány). Zkus upravit dotaz výše (např. bez roku nebo v češtině).</div>`;
        return;
      }

      const best = ranked[0];
      const others = ranked.slice(1, 18);
      const srcIcon = (s) => (s === "debrid" ? "🚀" : s === "hellspy" ? "🔥" : s === "prehraj" ? "⚡" : "☁️");
      const srcName = (s) => (s === "debrid" ? state.debridProvider.toUpperCase() : s === "hellspy" ? "Hellspy (zdarma)" : s === "prehraj" ? "Přehraj.to (zdarma)" : "Webshare");

      const playUnified = async (item) => {
        if (item.source === "debrid") {
          pushHistory({ id: meta.id, type: meta.type, title: meta.title, year: meta.year, poster: meta.poster, rating: meta.rating });
          closeModal();
          openVideoStream({ title: meta.title, subtitle: `🚀 ${item.subLabel}`, url: item.url, subtitles: subs });
        } else if (item.source === "hellspy") {
          showToast("🔥 Načítám Hellspy stream…", 2000);
          try {
            const r = await hellspyResolveDirect(item.id, item.hash);
            pushHistory({ id: meta.id, type: meta.type, title: meta.title, year: meta.year, poster: meta.poster, rating: meta.rating });
            closeModal();
            openVideoStream({ title: item.title, subtitle: `🔥 Hellspy ${r.quality || ""}`, url: r.stream_url, subtitles: [...(r.subtitles || []), ...subs] });
          } catch (err) { showToast(err.message, 4500); }
        } else if (item.source === "prehraj") {
          showToast("⚡ Načítám Přehraj.to stream…", 2000);
          try {
            const r = await apiGet(`/api/prehraj/resolve?path=${encodeURIComponent(item.path)}`);
            pushHistory({ id: meta.id, type: meta.type, title: meta.title, year: meta.year, poster: meta.poster, rating: meta.rating });
            closeModal();
            openVideoStream({ title: item.title, subtitle: "⚡ Přehraj.to (zdarma)", url: r.stream_url, subtitles: subs });
          } catch (err) { showToast(err.message, 4500); }
        } else if (item.source === "webshare") {
          if (!state.wsToken) { showToast("Přihlas se k Webshare v ⚙️ Systém (nebo pusť 🔥 Hellspy / ⚡ Přehraj.to zdarma).", 4500); closeModal(); switchTab("system"); return; }
          showToast("☁️ Získávám Webshare stream…", 2000);
          try {
            const res = await apiPost("/api/webshare/link", { ident: item.ident, token: state.wsToken });
            pushHistory({ id: meta.id, type: meta.type, title: meta.title, year: meta.year, poster: meta.poster, rating: meta.rating });
            closeModal();
            openVideoStream({ title: item.title, subtitle: meta.title, url: res.link, subtitles: subs });
          } catch (err) { showToast(err.message, 4500); }
        }
      };

      box.innerHTML = `
        <div style="font-size:12px;color:#93c5fd;margin-bottom:10px;padding:8px 12px;border-radius:10px;background:rgba(30,41,59,.75);border:1px solid rgba(148,163,184,.2);">
          ${esc(DEVICE_HW.summary)} ${subs.length ? `• 🇨🇿 ${subs.length} titulků připraveno` : ""}
        </div>
        <div style="margin-bottom:14px;padding:14px;border-radius:14px;background:linear-gradient(135deg,rgba(79,70,229,.28),rgba(16,185,129,.18));border:1px solid rgba(129,140,248,.55);">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:6px;">
            <span style="font-size:12px;font-weight:800;letter-spacing:.04em;color:#fde68a;">⭐ DOPORUČENÁ NEJLEPŠÍ VERZE PRO TVOJE ZAŘÍZENÍ</span>
            <span class="${best.browserPlayable ? "pill-mp4" : "pill-mkv"}">${best.source === "hellspy" || best.source === "prehraj" ? "🆓 MP4" : best.browserPlayable ? "✅ MP4 (TV)" : "MKV"}</span>
          </div>
          <strong style="display:block;font-size:15px;margin-bottom:4px;word-break:break-word;">${srcIcon(best.source)} ${esc(best.title)}</strong>
          <div style="font-size:12.5px;color:#e2e8f0;margin-bottom:4px;">${esc(best.hwVerdict)}</div>
          <div style="font-size:12px;color:#cbd5e1;margin-bottom:10px;">
            ${esc([srcName(best.source), best.sizeLabel, best.duration].filter(Boolean).join(" • "))}
            ${(best.tags || []).map((t) => `<span class="tag-mini">${esc(t)}</span>`).join("")}
          </div>
          <button class="btn btn-primary" id="playBestStreamBtn" tabindex="0">▶ Přehrát nejlepší verzi</button>
        </div>
        ${others.length ? `
          <div style="margin-bottom:8px;font-size:12.5px;color:#94a3b8;font-weight:700;">Další ověřené verze (${others.length}, duplikáty sloučeny):</div>
          <div class="list-stack">
            ${others.map((it, idx) => `
              <div class="list-item" style="flex-wrap:wrap;">
                <button class="btn btn-ghost" style="flex:1;text-align:left;padding:2px 4px;border:none;" data-play-ranked="${idx}" tabindex="0">
                  <strong style="display:block;word-break:break-word;">${srcIcon(it.source)} ${esc(it.title)}</strong>
                  <small style="display:block;color:${it.hwWarnings.length ? "#fcd34d" : "#86efac"};">${esc(it.hwVerdict)}</small>
                  <small style="color:#94a3b8;">${esc([srcName(it.source), it.sizeLabel, it.duration].filter(Boolean).join(" • "))} ${(it.tags || []).map((t) => `<span class="tag-mini">${esc(t)}</span>`).join("")}</small>
                </button>
                <div style="display:flex;gap:6px;align-items:center;">
                  ${it.isZip ? `<button class="btn btn-secondary" data-zip-peek="${esc(it.ident)}" tabindex="0">🔍 Co je uvnitř</button>` : ""}
                  <span class="${it.browserPlayable ? "pill-mp4" : "pill-mkv"}">${it.source === "hellspy" || it.source === "prehraj" ? "🆓 MP4" : it.browserPlayable ? "✅ MP4" : "MKV"}</span>
                </div>
              </div>`).join("")}
          </div>` : ""}
      `;

      $("playBestStreamBtn").onclick = () => playUnified(best);
      box.querySelectorAll("[data-play-ranked]").forEach((btn) => {
        btn.onclick = () => playUnified(others[Number(btn.dataset.playRanked)]);
      });
      box.querySelectorAll("[data-zip-peek]").forEach((btn) => {
        btn.onclick = async () => {
          showToast("🔍 Nakukuji do ZIP archivu bez stahování…", 2000);
          try {
            const p = await apiPost("/api/webshare/zip_peek", { ident: btn.dataset.zipPeek, token: state.wsToken });
            const list = (p.entries || []).slice(0, 12).map((e) => e.name).join(" • ");
            showToast(list ? `📦 Obsah ZIP: ${list}` : (p.description || "Archiv neobsahuje čitelný seznam."), 6500);
          } catch (e) { showToast(e.message); }
        };
      });
    };

    const epStoreKey = pKey(`ser_${meta.id}`);
    let activeSeason = seasons[0] || 1;
    let selectedEpCode = "";
    const loadSeriesState = () => loadJson(epStoreKey, { lastCode: "", watched: [] });
    const markEpisodePicked = (code) => {
      const st = loadSeriesState();
      st.lastCode = code;
      if (!st.watched.includes(code)) st.watched.push(code);
      saveJson(epStoreKey, st);
    };

    const selectEpisode = (sNum, eNum) => {
      const code = `S${String(sNum).padStart(2, "0")}E${String(eNum).padStart(2, "0")}`;
      selectedEpCode = code;
      markEpisodePicked(code);
      renderSeasonEps(activeSeason, $("detEpSearch")?.value || "");
      const czBase = origSearchQuery && origSearchQuery.toLowerCase() !== (meta.title || "").toLowerCase() ? `${origSearchQuery} ${code}` : `${meta.title} ${code}`;
      const enBase = origSearchQuery && origSearchQuery.toLowerCase() !== (meta.title || "").toLowerCase() ? `${meta.title} ${code}` : "";
      loadSources(czBase, `${meta.id}:${sNum}:${eNum}`, enBase);
    };

    const renderSeasonEps = (sNum, filterText = "") => {
      activeSeason = sNum;
      const serSt = loadSeriesState();
      if ($("detContinueEpWrap")) {
        $("detContinueEpWrap").innerHTML = serSt.lastCode
          ? `<button class="btn btn-primary" type="button" id="detContEpBtn" style="padding:5px 10px;font-size:12px;" tabindex="0">▶ Pokračovat: ${esc(serSt.lastCode)}</button>`
          : "";
        if ($("detContEpBtn")) {
          $("detContEpBtn").onclick = () => {
            const m = /^S(\d+)E(\d+)$/i.exec(serSt.lastCode);
            if (m) {
              const s = Number(m[1]), e = Number(m[2]);
              $("detSeasonBar").querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", Number(c.dataset.season) === s));
              renderSeasonEps(s, "");
              selectEpisode(s, e);
            }
          };
        }
      }
      const q = filterText.trim().toLowerCase();
      let eps = (meta.videos || []).filter((v) => v.season === sNum);
      if (q) {
        const direct = /^s?(\d{1,2})[ex](\d{1,3})$/i.exec(q.replace(/\s+/g, ""));
        if (direct) {
          const ts = Number(direct[1]), te = Number(direct[2]);
          eps = (meta.videos || []).filter((v) => v.season === ts && v.episode === te);
        } else {
          eps = (meta.videos || []).filter((v) => {
            const code = `s${String(v.season).padStart(2, "0")}e${String(v.episode).padStart(2, "0")}`;
            return code.includes(q) || String(v.episode) === q || (v.title || "").toLowerCase().includes(q) || (v.overview || "").toLowerCase().includes(q);
          });
        }
      }
      $("detEpList").innerHTML = eps.map((ep) => {
        const code = `S${String(ep.season).padStart(2, "0")}E${String(ep.episode).padStart(2, "0")}`;
        const isWatched = serSt.watched.includes(code);
        const isSel = selectedEpCode === code;
        return `
          <button class="list-item" data-ep-s="${ep.season}" data-ep-e="${ep.episode}" tabindex="0" style="min-width:240px;max-width:260px;flex:0 0 auto;flex-direction:column;align-items:flex-start;gap:6px;padding:8px;${isSel ? "border-color:#818cf8;background:rgba(79,70,229,.22);" : ""}">
            <div style="display:flex;gap:8px;align-items:center;width:100%;">
              ${ep.thumbnail ? `<img src="${esc(ep.thumbnail)}" style="width:68px;height:42px;object-fit:cover;border-radius:6px;flex-shrink:0;" loading="lazy" />` : ""}
              <div style="min-width:0;flex:1;text-align:left;">
                <strong style="display:block;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${code} ${isWatched ? `<span style="color:#86efac;font-size:11px;">✓</span>` : ""}</strong>
                <small style="display:block;color:#e2e8f0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(ep.title)}</small>
              </div>
            </div>
            ${ep.overview ? `<small style="display:block;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;width:100%;text-align:left;">${esc(ep.overview)}</small>` : ""}
            <span class="q-tag" style="align-self:flex-end;">${isSel ? "Vybráno" : "▶ Díl"}</span>
          </button>`;
      }).join("") || `<div class="empty">Žádný díl neodpovídá „${esc(filterText)}“.</div>`;
      $("detEpList").querySelectorAll("[data-ep-s]").forEach((b) => {
        b.onclick = () => selectEpisode(Number(b.dataset.epS), Number(b.dataset.epE));
      });
      if ($("detEpPrevBtn")) $("detEpPrevBtn").onclick = () => $("detEpList").scrollBy({ left: -520, behavior: "smooth" });
      if ($("detEpNextBtn")) $("detEpNextBtn").onclick = () => $("detEpList").scrollBy({ left: 520, behavior: "smooth" });
      $("detEpList").onwheel = (e) => {
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
          e.preventDefault();
          $("detEpList").scrollLeft += e.deltaY * 1.4;
        }
      };
    };

    if (seasons.length) {
      const serSt = loadSeriesState();
      const initMatch = /^S(\d+)E(\d+)$/i.exec(serSt.lastCode || "");
      const initSeason = initMatch && seasons.includes(Number(initMatch[1])) ? Number(initMatch[1]) : seasons[0];
      $("detSeasonBar").querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", Number(c.dataset.season) === initSeason));
      renderSeasonEps(initSeason, "");
      $("detSeasonBar").querySelectorAll("[data-season]").forEach((b) => {
        b.onclick = () => {
          $("detSeasonBar").querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
          b.classList.add("active");
          if ($("detEpSearch")) $("detEpSearch").value = "";
          renderSeasonEps(Number(b.dataset.season), "");
        };
      });
      if ($("detEpSearch")) {
        $("detEpSearch").oninput = () => renderSeasonEps(activeSeason, $("detEpSearch").value);
      }
    }
    $("detSearchWsBtn").onclick = () => loadSources(primaryWsQuery, meta.id, altWsQuery);
    $("detWsForm").onsubmit = (e) => {
      e.preventDefault();
      const customQ = $("detWsInput").value.trim();
      if (customQ) loadSources(customQ, meta.id, "");
    };
    loadSources(primaryWsQuery, meta.id, altWsQuery);
  }

  // -------------------------------------------------------------------------
  // TAB 1: 🔍 Hledat (Movies, Webshare, Books, Radios in one place!)
  // -------------------------------------------------------------------------
  async function executeSearchInto(box, q, showClose = false) {
    if (!q || !box) return;
    box.innerHTML = `<div class="loading">Hledám „${esc(q)}“…</div>`;
    const closeBar = showClose
      ? `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><strong style="font-size:13px;color:#93c5fd;">🔍 Výsledky pro „${esc(q)}“</strong><button class="btn btn-secondary" type="button" id="homeSrCloseBtn" style="padding:4px 10px;font-size:12px;" tabindex="0">✕ Zavřít výsledky</button></div>`
      : "";
    const wireClose = () => {
      if (showClose && $("homeSrCloseBtn")) {
        $("homeSrCloseBtn").onclick = () => { box.classList.add("hidden"); box.innerHTML = ""; if ($("homeSrInput")) $("homeSrInput").value = ""; };
      }
    };
    try {
      if (state.searchScope === "movies") {
        const [m, s] = await Promise.all([
          apiGet(`/api/discover?type=movie&q=${encodeURIComponent(q)}`),
          apiGet(`/api/discover?type=series&q=${encodeURIComponent(q)}`),
        ]);
        const all = [...(m.items || []), ...(s.items || [])];
        box.innerHTML = `${closeBar}<div class="grid-posters">${all.map((it) => posterCardHtml(it, 0, q)).join("") || '<div class="empty">Nic nenalezeno. Zkus přepnout na 🔥 Hellspy, ⚡ Přehraj.to nebo ☁️ Webshare.</div>'}</div>`;
        wirePosterCards(box);
      } else if (state.searchScope === "hellspy") {
        const res = await hellspySearchDirect(q);
        const items = res.items || [];
        box.innerHTML = `${closeBar}<div class="list-stack">${items.map((h) => `
          <button class="list-item" data-hs-id="${esc(h.id)}" data-hs-hash="${esc(h.hash)}" data-hs-nm="${esc(h.title)}" tabindex="0">
            <div style="flex:1;min-width:0;text-align:left;"><strong>🔥 ${esc(h.title)}</strong><small style="display:block;color:#fdba74;">${esc([h.sizeLabel, h.duration].filter(Boolean).join(" • "))} ${(h.tags || []).map((t) => `<span class="tag-mini">${esc(t)}</span>`).join("")}</small></div>
            <span class="pill-mp4">🆓 MP4</span>
          </button>`).join("") || '<div class="empty">Na Hellspy nic nenalezeno.</div>'}</div>`;
        box.querySelectorAll("[data-hs-id]").forEach((b) => {
          b.onclick = async () => {
            showToast("🔥 Načítám Hellspy stream…", 2000);
            try {
              const r = await hellspyResolveDirect(b.dataset.hsId, b.dataset.hsHash);
              openVideoStream({ title: b.dataset.hsNm, subtitle: `🔥 Hellspy ${r.quality || ""}`, url: r.stream_url, subtitles: r.subtitles || [] });
            } catch (err) { showToast(err.message, 4500); }
          };
        });
      } else if (state.searchScope === "prehraj") {
        const res = await apiGet(`/api/prehraj/search?q=${encodeURIComponent(q)}`);
        const items = res.items || [];
        box.innerHTML = `${closeBar}<div class="list-stack">${items.map((p) => `
          <button class="list-item" data-pr-path="${esc(p.path)}" data-pr-nm="${esc(p.title)}" tabindex="0">
            <div style="flex:1;min-width:0;text-align:left;"><strong>⚡ ${esc(p.title)}</strong><small style="display:block;color:#fde68a;">Přehraj.to (zdarma) ${(p.tags || []).map((t) => `<span class="tag-mini">${esc(t)}</span>`).join("")}</small></div>
            <span class="pill-mp4">🆓 MP4</span>
          </button>`).join("") || '<div class="empty">Na Přehraj.to nic nenalezeno.</div>'}</div>`;
        box.querySelectorAll("[data-pr-path]").forEach((b) => {
          b.onclick = async () => {
            showToast("⚡ Načítám Přehraj.to stream…", 2000);
            try {
              const r = await apiGet(`/api/prehraj/resolve?path=${encodeURIComponent(b.dataset.prPath)}`);
              openVideoStream({ title: b.dataset.prNm, subtitle: "⚡ Přehraj.to (zdarma)", url: r.stream_url });
            } catch (err) { showToast(err.message, 4500); }
          };
        });
      } else if (state.searchScope === "archive") {
        const res = await apiGet(`/api/archive/search?q=${encodeURIComponent(q)}`);
        const items = res.items || [];
        box.innerHTML = `${closeBar}<div class="grid-posters">${items.map((it) => `
          <button class="card poster-card" data-arc-id="${esc(it.id)}" data-arc-t="${esc(it.title)}" tabindex="0">
            <img class="poster-img" src="${esc(it.poster)}" alt="${esc(it.title)}" loading="lazy" />
            <div class="poster-info"><strong>${esc(it.title)}</strong><small>${esc([it.year, "🆓 Archive.org MP4"].filter(Boolean).join(" • "))}</small></div>
          </button>`).join("") || '<div class="empty">Na Archive.org nic nenalezeno.</div>'}</div>`;
        box.querySelectorAll("[data-arc-id]").forEach((b) => {
          b.onclick = async () => {
            showToast(`🎞️ Načítám zdarma stream: ${b.dataset.arcT}…`, 2500);
            try {
              const r = await apiGet(`/api/archive/resolve?id=${encodeURIComponent(b.dataset.arcId)}`);
              openVideoStream({ title: r.title || b.dataset.arcT, subtitle: "🆓 Internet Archive (MP4 zdarma)", url: r.stream_url });
            } catch (err) { showToast(err.message, 4500); }
          };
        });
      } else if (state.searchScope === "webshare") {
        const res = await apiPost("/api/webshare/search", { q, token: state.wsToken, category: "video" });
        const items = res.items || [];
        box.innerHTML = `${closeBar}<div class="list-stack">${items.map((f) => `
          <button class="list-item" data-ws-id="${esc(f.ident)}" data-ws-nm="${esc(f.name)}" tabindex="0">
            <div style="flex:1;min-width:0;"><strong>▶ ${esc(f.name)}</strong><small style="display:block;color:#94a3b8;">${esc(f.sizeLabel)} ${(f.tags || []).map((t) => `<span class="tag-mini">${esc(t)}</span>`).join("")}</small></div>
            <span class="${f.browserPlayable ? "pill-mp4" : "pill-mkv"}">${f.browserPlayable ? "✅ MP4 (TV)" : "MKV"}</span>
          </button>`).join("") || '<div class="empty">Na Webshare nic nenalezeno.</div>'}</div>`;
        box.querySelectorAll("[data-ws-id]").forEach((b) => {
          b.onclick = async () => {
            if (!state.wsToken) { showToast("Přihlas se k Webshare v ⚙️ Systém.", 4000); switchTab("system"); return; }
            try {
              const l = await apiPost("/api/webshare/link", { ident: b.dataset.wsId, token: state.wsToken });
              openVideoStream({ title: b.dataset.wsNm, subtitle: "Webshare stream", url: l.link });
            } catch (e) { showToast(e.message, 4500); }
          };
        });
      } else if (state.searchScope === "books") {
        const [freeRes, wsRes] = await Promise.all([
          apiGet(`/api/books/search?q=${encodeURIComponent(q)}`),
          state.wsToken ? apiPost("/api/webshare/search", { q, token: state.wsToken, category: "all" }).catch(() => ({ items: [] })) : Promise.resolve({ items: [] }),
        ]);
        const wsBooks = (wsRes.items || []).filter((f) => f.isBook).slice(0, 8);
        const freeBooks = freeRes.items || [];
        box.innerHTML = `${closeBar}
          <div class="grid-books">
            ${freeBooks.map((b) => `<button class="card" data-bk-url="${esc(b.read_url)}" data-bk-t="${esc(b.title)}" data-bk-a="${esc(b.author)}" tabindex="0"><strong>📖 ${esc(b.title)}</strong><small style="color:#93c5fd;">✍️ ${esc(b.author)}</small><small style="color:#94a3b8;">${esc(b.source)}</small></button>`).join("")}
            ${wsBooks.map((f) => `<button class="card" data-ws-bk="${esc(f.ident)}" data-ws-t="${esc(f.name)}" tabindex="0"><strong>☁️ ${esc(f.name)}</strong><small style="color:#86efac;">Webshare EPUB/TXT • ${esc(f.sizeLabel)}</small></button>`).join("")}
          </div>`;
        wireBookButtons(box);
      } else {
        const r = await apiGet(`/api/radios?q=${encodeURIComponent(q)}&kids=${state.kids}`);
        box.innerHTML = `${closeBar}<div class="grid-channels">${(r.items || []).map((x) => `<button class="card" data-rad-u="${esc(x.stream_url)}" data-rad-n="${esc(x.name)}" data-rad-g="${esc(x.genre || "")}" tabindex="0"><strong>📻 ${esc(x.name)}</strong><small style="color:#94a3b8;">${esc(x.genre || "")}</small></button>`).join("")}</div>`;
        box.querySelectorAll("[data-rad-u]").forEach((b) => { b.onclick = () => playAudio(`📻 ${b.dataset.radN}`, b.dataset.radG, b.dataset.radU); });
      }
      wireClose();
    } catch (e) { box.innerHTML = `${closeBar}<div class="empty">Chyba: ${esc(e.message)}</div>`; wireClose(); }
  }

  async function renderSearch(initialQuery = "") {
    $("stageTitle").textContent = "🔍 Hledat vše";
    $("stageBadge").textContent = "Filmy • Webshare • Knihy • Rádia";
    $("stageActions").innerHTML = "";
    $("stageBody").innerHTML = `
      <div class="chip-bar" id="srScopeBar">
        <button class="chip ${state.searchScope === "movies" ? "active" : ""}" data-sc="movies" tabindex="0">🎬 Filmy &amp; Seriály</button>
        <button class="chip ${state.searchScope === "hellspy" ? "active" : ""}" data-sc="hellspy" tabindex="0">🔥 Hellspy (zdarma)</button>
        <button class="chip ${state.searchScope === "prehraj" ? "active" : ""}" data-sc="prehraj" tabindex="0">⚡ Přehraj.to (zdarma)</button>
        <button class="chip ${state.searchScope === "webshare" ? "active" : ""}" data-sc="webshare" tabindex="0">☁️ Webshare</button>
        <button class="chip ${state.searchScope === "archive" ? "active" : ""}" data-sc="archive" tabindex="0">🎞️ Archive.org (zdarma)</button>
        <button class="chip ${state.searchScope === "books" ? "active" : ""}" data-sc="books" tabindex="0">📚 E-knihy</button>
        <button class="chip ${state.searchScope === "radios" ? "active" : ""}" data-sc="radios" tabindex="0">📻 Rádia</button>
      </div>
      <form class="search-row" id="srForm">
        <input class="input" id="srInput" type="search" value="${esc(initialQuery)}" placeholder="Zadej název filmu, seriálu, knihy, autora nebo rádia…" />
        <button class="btn btn-primary" type="submit" tabindex="0">🔍 Hledat</button>
      </form>
      <div id="srResults"><div class="empty">Zadej dotaz a stiskni Hledat.</div></div>
    `;

    const runSearch = async (q) => {
      if (!q) return;
      const box = $("srResults");
      box.innerHTML = `<div class="loading">Hledám „${esc(q)}“…</div>`;
      try {
        if (state.searchScope === "movies") {
          const [m, s] = await Promise.all([
            apiGet(`/api/discover?type=movie&q=${encodeURIComponent(q)}`),
            apiGet(`/api/discover?type=series&q=${encodeURIComponent(q)}`),
          ]);
          const all = [...(m.items || []), ...(s.items || [])];
          box.innerHTML = `<div class="grid-posters">${all.map((it) => posterCardHtml(it, 0, q)).join("") || '<div class="empty">Nic nenalezeno. Zkus přepnout na ☁️ Webshare nebo 🎞️ Free Filmy.</div>'}</div>`;
          wirePosterCards(box);
        } else if (state.searchScope === "hellspy") {
          const res = await hellspySearchDirect(q);
          const items = res.items || [];
          box.innerHTML = `<div class="list-stack">${items.map((h) => `
            <button class="list-item" data-hs-id="${esc(h.id)}" data-hs-hash="${esc(h.hash)}" data-hs-nm="${esc(h.title)}" tabindex="0">
              <div style="flex:1;min-width:0;text-align:left;"><strong>🔥 ${esc(h.title)}</strong><small style="display:block;color:#fdba74;">${esc([h.sizeLabel, h.duration].filter(Boolean).join(" • "))} ${(h.tags || []).map((t) => `<span class="tag-mini">${esc(t)}</span>`).join("")}</small></div>
              <span class="pill-mp4">🆓 MP4</span>
            </button>`).join("") || '<div class="empty">Na Hellspy nic nenalezeno.</div>'}</div>`;
          box.querySelectorAll("[data-hs-id]").forEach((b) => {
            b.onclick = async () => {
              showToast("🔥 Načítám Hellspy stream…", 2000);
              try {
                const r = await hellspyResolveDirect(b.dataset.hsId, b.dataset.hsHash);
                openVideoStream({ title: b.dataset.hsNm, subtitle: `🔥 Hellspy ${r.quality || ""}`, url: r.stream_url, subtitles: r.subtitles || [] });
              } catch (err) { showToast(err.message, 4500); }
            };
          });
        } else if (state.searchScope === "prehraj") {
          const res = await apiGet(`/api/prehraj/search?q=${encodeURIComponent(q)}`);
          const items = res.items || [];
          box.innerHTML = `<div class="list-stack">${items.map((p) => `
            <button class="list-item" data-pr-path="${esc(p.path)}" data-pr-nm="${esc(p.title)}" tabindex="0">
              <div style="flex:1;min-width:0;text-align:left;"><strong>⚡ ${esc(p.title)}</strong><small style="display:block;color:#fde68a;">Přehraj.to (zdarma) ${(p.tags || []).map((t) => `<span class="tag-mini">${esc(t)}</span>`).join("")}</small></div>
              <span class="pill-mp4">🆓 MP4</span>
            </button>`).join("") || '<div class="empty">Na Přehraj.to nic nenalezeno.</div>'}</div>`;
          box.querySelectorAll("[data-pr-path]").forEach((b) => {
            b.onclick = async () => {
              showToast("⚡ Načítám Přehraj.to stream…", 2000);
              try {
                const r = await apiGet(`/api/prehraj/resolve?path=${encodeURIComponent(b.dataset.prPath)}`);
                openVideoStream({ title: b.dataset.prNm, subtitle: "⚡ Přehraj.to (zdarma)", url: r.stream_url });
              } catch (err) { showToast(err.message, 4500); }
            };
          });
        } else if (state.searchScope === "archive") {
          const res = await apiGet(`/api/archive/search?q=${encodeURIComponent(q)}`);
          const items = res.items || [];
          box.innerHTML = `<div class="grid-posters">${items.map((it) => `
            <button class="card poster-card" data-arc-id="${esc(it.id)}" data-arc-t="${esc(it.title)}" tabindex="0">
              <img class="poster-img" src="${esc(it.poster)}" alt="${esc(it.title)}" loading="lazy" />
              <div class="poster-info"><strong>${esc(it.title)}</strong><small>${esc([it.year, "🆓 Archive.org MP4"].filter(Boolean).join(" • "))}</small></div>
            </button>`).join("") || '<div class="empty">Na Archive.org nic nenalezeno (zkus anglický název klasiky, např. Chaplin, Hitchcock, Metropolis).</div>'}</div>`;
          box.querySelectorAll("[data-arc-id]").forEach((b) => {
            b.onclick = async () => {
              showToast(`🎞️ Načítám zdarma stream: ${b.dataset.arcT}…`, 2500);
              try {
                const r = await apiGet(`/api/archive/resolve?id=${encodeURIComponent(b.dataset.arcId)}`);
                openVideoStream({ title: r.title || b.dataset.arcT, subtitle: "🆓 Internet Archive (MP4 zdarma)", url: r.stream_url });
              } catch (err) { showToast(err.message, 4500); }
            };
          });
        } else if (state.searchScope === "webshare") {
          const res = await apiPost("/api/webshare/search", { q, token: state.wsToken, category: "video" });
          const items = res.items || [];
          box.innerHTML = `<div class="list-stack">${items.map((f) => `
            <button class="list-item" data-ws-id="${esc(f.ident)}" data-ws-nm="${esc(f.name)}" tabindex="0">
              <div style="flex:1;min-width:0;"><strong>▶ ${esc(f.name)}</strong><small style="display:block;color:#94a3b8;">${esc(f.sizeLabel)} ${(f.tags || []).map((t) => `<span class="tag-mini">${esc(t)}</span>`).join("")}</small></div>
              <span class="${f.browserPlayable ? "pill-mp4" : "pill-mkv"}">${f.browserPlayable ? "✅ MP4 (TV)" : "MKV"}</span>
            </button>`).join("") || '<div class="empty">Na Webshare nic nenalezeno.</div>'}</div>`;
          box.querySelectorAll("[data-ws-id]").forEach((b) => {
            b.onclick = async () => {
              if (!state.wsToken) { showToast("Přihlas se k Webshare v ⚙️ Systém.", 4000); switchTab("system"); return; }
              try {
                const l = await apiPost("/api/webshare/link", { ident: b.dataset.wsId, token: state.wsToken });
                openVideoStream({ title: b.dataset.wsNm, subtitle: "Webshare stream", url: l.link });
              } catch (e) { showToast(e.message, 4500); }
            };
          });
        } else if (state.searchScope === "books") {
          const [freeRes, wsRes] = await Promise.all([
            apiGet(`/api/books/search?q=${encodeURIComponent(q)}`),
            state.wsToken ? apiPost("/api/webshare/search", { q, token: state.wsToken, category: "all" }).catch(() => ({ items: [] })) : Promise.resolve({ items: [] }),
          ]);
          const wsBooks = (wsRes.items || []).filter((f) => f.isBook).slice(0, 8);
          const freeBooks = freeRes.items || [];
          box.innerHTML = `
            <div class="grid-books">
              ${freeBooks.map((b) => `<button class="card" data-bk-url="${esc(b.read_url)}" data-bk-t="${esc(b.title)}" data-bk-a="${esc(b.author)}" tabindex="0"><strong>📖 ${esc(b.title)}</strong><small style="color:#93c5fd;">✍️ ${esc(b.author)}</small><small style="color:#94a3b8;">${esc(b.source)}</small></button>`).join("")}
              ${wsBooks.map((f) => `<button class="card" data-ws-bk="${esc(f.ident)}" data-ws-t="${esc(f.name)}" tabindex="0"><strong>☁️ ${esc(f.name)}</strong><small style="color:#86efac;">Webshare EPUB/TXT • ${esc(f.sizeLabel)}</small></button>`).join("")}
            </div>`;
          wireBookButtons(box);
        } else {
          const r = await apiGet(`/api/radios?q=${encodeURIComponent(q)}&kids=${state.kids}`);
          box.innerHTML = `<div class="grid-channels">${(r.items || []).map((x) => `<button class="card" data-rad-u="${esc(x.stream_url)}" data-rad-n="${esc(x.name)}" data-rad-g="${esc(x.genre || "")}" tabindex="0"><strong>📻 ${esc(x.name)}</strong><small style="color:#94a3b8;">${esc(x.genre || "")}</small></button>`).join("")}</div>`;
          box.querySelectorAll("[data-rad-u]").forEach((b) => { b.onclick = () => playAudio(`📻 ${b.dataset.radN}`, b.dataset.radG, b.dataset.radU); });
        }
      } catch (e) { box.innerHTML = `<div class="empty">Chyba: ${esc(e.message)}</div>`; }
    };

    $("srScopeBar").querySelectorAll(".chip").forEach((c) => {
      c.onclick = () => {
        state.searchScope = c.dataset.sc;
        $("srScopeBar").querySelectorAll(".chip").forEach((x) => x.classList.toggle("active", x.dataset.sc === state.searchScope));
        if ($("srInput").value.trim()) runSearch($("srInput").value.trim());
      };
    });
    $("srForm").onsubmit = (e) => { e.preventDefault(); runSearch($("srInput").value.trim()); };
    if (initialQuery) runSearch(initialQuery);
  }

  // -------------------------------------------------------------------------
  // TAB 2: 📺 Živá TV (Stanice | 📅 TV Program + XMLTV EPG + Custom M3U!)
  // -------------------------------------------------------------------------
  async function playLiveChannelByIndex(idx) {
    const ch = state.tvChannels[idx];
    if (!ch) return;
    showToast(`📺 Ladím ${ch.name}…`, 2000);
    if (ch.custom) {
      openVideoStream({ title: `📺 ${ch.name}`, subtitle: "Vlastní M3U", url: ch.stream_url, fallbackUrl: `/api/hls-proxy?url=${encodeURIComponent(ch.stream_url)}`, channelIdx: idx });
      return;
    }
    try {
      const res = await apiGet(`/api/livetv/resolve?id=${encodeURIComponent(ch.id)}`);
      openVideoStream({
        title: `📺 ${res.name} (${res.quality})`,
        subtitle: res.description,
        url: ch.source === "ct" ? res.proxy_url : res.direct_url,
        fallbackUrl: ch.source === "ct" ? res.direct_url : res.proxy_url,
        channelIdx: idx,
      });
    } catch (e) { showToast(e.message, 4500); }
  }

  async function renderLiveTv(cat = state.tvCat) {
    state.tvCat = cat;
    $("stageTitle").textContent = state.tvMode === "epg" ? "📅 TV Program (EPG)" : "📺 Živá TV zdarma";
    $("stageActions").innerHTML = `
      <button class="btn ${state.tvMode === "channels" ? "btn-primary" : "btn-secondary"}" id="tvModeCh" tabindex="0">📺 Stanice</button>
      <button class="btn ${state.tvMode === "epg" ? "btn-primary" : "btn-secondary"}" id="tvModeEpg" tabindex="0">📅 TV Program</button>
    `;
    $("tvModeCh").onclick = () => { state.tvMode = "channels"; renderLiveTv(state.tvCat); };
    $("tvModeEpg").onclick = () => { state.tvMode = "epg"; renderLiveTv(state.tvCat); };

    $("stageBody").innerHTML = `<div class="loading">Načítám TV stanice…</div>`;
    try {
      const data = await apiGet(`/api/livetv/channels?category=${encodeURIComponent(cat)}&kids=${state.kids}`);
      state.tvChannels = [...(data.channels || []), ...(cat === "all" || cat === "cz" ? state.customM3u : [])];
      state.tvCategories = data.categories || [];
      $("stageBadge").textContent = `${state.tvChannels.length} stanic`;

      if (state.tvMode === "epg") {
        renderEpgPane();
        return;
      }

      const chips = state.tvCategories.map((c) => `<button class="chip ${c.id === cat ? "active" : ""}" data-cat="${esc(c.id)}" tabindex="0">${esc(c.label)}</button>`).join("");
      const cards = state.tvChannels.map((ch, idx) => `
        <button class="card ch-card" data-ch-idx="${idx}" tabindex="0">
          <div class="ch-logo">${ch.logo ? `<img src="${esc(ch.logo)}" alt="" loading="lazy" onerror="this.remove()" />` : "📺"}</div>
          <div class="ch-meta">
            <div class="ch-top"><strong>${esc(ch.name)}</strong><span class="q-tag">${esc(ch.quality || "HD")}</span></div>
            <small>${esc(ch.description || "Živé vysílání")}</small>
          </div>
        </button>`).join("");

      $("stageBody").innerHTML = `<div class="chip-bar" id="tvChipBar">${chips}</div><div class="grid-channels">${cards || '<div class="empty">Žádné stanice.</div>'}</div>`;
      $("tvChipBar").querySelectorAll(".chip").forEach((b) => { b.onclick = () => renderLiveTv(b.dataset.cat); });
      $("stageBody").querySelectorAll("[data-ch-idx]").forEach((b) => { b.onclick = () => playLiveChannelByIndex(Number(b.dataset.chIdx)); });
    } catch (e) { $("stageBody").innerHTML = `<div class="empty">Chyba: ${esc(e.message)}</div>`; }
  }

  async function renderEpgPane(selectedId = state.epgChannelId) {
    const list = state.tvChannels.filter((c) => c.source === "ct" || c.epg_id);
    const chs = list.length ? list : state.tvChannels.slice(0, 12);
    if (!chs.some((c) => c.id === selectedId) && chs.length) selectedId = chs[0].id;
    state.epgChannelId = selectedId;

    $("stageBody").innerHTML = `
      <div class="epg-layout">
        <div class="epg-channels" id="epgChList">
          ${chs.map((c) => `<button class="epg-row ${c.id === selectedId ? "current" : ""}" data-epg-ch="${esc(c.id)}" tabindex="0"><div><strong>${esc(c.name)}</strong><div style="font-size:11.5px;color:#94a3b8;">${esc(c.quality || "HD")} • ${esc(c.country || "CZ")}</div></div></button>`).join("")}
        </div>
        <div class="epg-schedule" id="epgSchedBox"><div class="loading">Načítám TV program (ČT + XMLTV)…</div></div>
      </div>
    `;
    $("epgChList").querySelectorAll("[data-epg-ch]").forEach((b) => { b.onclick = () => renderEpgPane(b.dataset.epgCh); });

    try {
      const epg = await apiGet(`/api/livetv/epg?id=${encodeURIComponent(selectedId)}`);
      const sched = epg.schedule || [];
      const chIdx = state.tvChannels.findIndex((c) => c.id === selectedId);
      const head = `
        <div class="epg-head-bar">
          <div>
            <strong>📅 ${esc(epg.channel_name)}</strong>
            <div style="font-size:12.5px;color:#93c5fd;">${epg.now ? `Právě běží: ${esc(epg.now.title)} (${esc(epg.now.start)}–${esc(epg.now.end)})` : esc(epg.channel_description)}</div>
          </div>
          ${chIdx >= 0 ? `<button class="btn btn-primary" id="epgWatchBtn" tabindex="0">▶ Sledovat živě</button>` : ""}
        </div>`;
      const rows = sched.map((it) => `
        <button class="epg-row ${it.isCurrent ? "current" : ""}" data-epg-t="${esc(it.title)}" data-epg-d="${esc(it.description || it.subtitle || "Bez popisu.")}" tabindex="0">
          <div class="epg-time">${esc(it.start)}<div style="font-size:10.5px;color:#94a3b8;font-weight:500;">do ${esc(it.end)}</div></div>
          <div style="flex:1;min-width:0;">
            <div>${it.isCurrent ? '<span class="epg-live-pill">PRÁVĚ BĚŽÍ</span>' : ""}<strong>${esc(it.title)}</strong></div>
            ${it.isCurrent && it.progressPercent ? `<div class="progress-bar"><i style="width:${it.progressPercent}%"></i></div>` : ""}
            ${it.genre || it.subtitle ? `<div style="font-size:12px;color:#93c5fd;margin-top:2px;">${esc([it.genre, it.subtitle].filter(Boolean).join(" • "))}</div>` : ""}
            ${it.description ? `<div style="font-size:12px;color:#cbd5e1;margin-top:3px;">${esc(it.description)}</div>` : ""}
          </div>
        </button>`).join("");
      $("epgSchedBox").innerHTML = head + (rows || '<div class="empty">Hodinový program pro tuto stanici není v XMLTV feedu.</div>');
      if ($("epgWatchBtn")) $("epgWatchBtn").onclick = () => playLiveChannelByIndex(chIdx);
      $("epgSchedBox").querySelectorAll("[data-epg-t]").forEach((r) => { r.onclick = () => showToast(`${r.dataset.epgT}: ${r.dataset.epgD}`, 5500); });
      const cur = $("epgSchedBox").querySelector(".epg-row.current");
      if (cur) cur.scrollIntoView({ block: "center" });
    } catch (e) { $("epgSchedBox").innerHTML = `<div class="empty">Chyba EPG: ${esc(e.message)}</div>`; }
  }

  // -------------------------------------------------------------------------
  // TAB 3: 🎧 Audio (Hudba & Rádia | Audioknihy | Knihy & Čtečka — 1:1 Android TV!)
  // -------------------------------------------------------------------------
  async function renderAudioHub() {
    if (state.audioSub === "books") state.audioSub = "radios";
    $("stageTitle").textContent = state.kids ? "🎧 Rádio & Pohádky" : "🎧 Audio & Rádia";
    $("stageActions").innerHTML = `
      <button class="btn ${state.audioSub === "radios" ? "btn-primary" : "btn-secondary"}" id="auRadBtn" tabindex="0">🎵 Rádia</button>
      <button class="btn ${state.audioSub === "audiobooks" ? "btn-primary" : "btn-secondary"}" id="auAbBtn" tabindex="0">🎧 Audioknihy</button>
    `;
    $("auRadBtn").onclick = () => { state.audioSub = "radios"; renderAudioHub(); };
    $("auAbBtn").onclick = () => { state.audioSub = "audiobooks"; renderAudioHub(); };

    if (state.audioSub === "radios") renderRadiosBody();
    else renderAudiobooksBody();
  }

  async function renderBooksHub() {
    $("stageTitle").textContent = state.kids ? "📖 Knížky & První čtení" : "📖 Knihy & Čtečka";
    $("stageActions").innerHTML = "";
    renderBooksBody();
  }

  async function renderRadiosBody(q = "") {
    $("stageBadge").textContent = "CZ/SK rádia + RadioBrowser";
    $("stageBody").innerHTML = `
      <form class="search-row" id="radForm"><input class="input" id="radIn" value="${esc(q)}" placeholder="Hledat rádio (Evropa 2, Impuls, Rock, Pohádky)…" /><button class="btn btn-primary" type="submit" tabindex="0">🔍 Hledat</button></form>
      <div id="radBox"><div class="loading">Načítám rádia…</div></div>`;
    $("radForm").onsubmit = (e) => { e.preventDefault(); renderRadiosBody($("radIn").value.trim()); };
    try {
      const data = await apiGet(`/api/radios?q=${encodeURIComponent(q)}&kids=${state.kids}`);
      const items = data.items || [];
      $("radBox").innerHTML = `<div class="grid-channels">${items.map((r) => `
        <button class="card" data-ru="${esc(r.stream_url)}" data-rn="${esc(r.name)}" data-rg="${esc(r.genre || "")}" tabindex="0">
          <div class="ch-top"><strong>📻 ${esc(r.name)}</strong><span class="q-tag">${r.bitrate || 128}k</span></div>
          <small style="color:#94a3b8;">${esc(r.genre || "Online rádio")}</small>
        </button>`).join("")}</div>`;
      $("radBox").querySelectorAll("[data-ru]").forEach((b) => { b.onclick = () => playAudio(`📻 ${b.dataset.rn}`, b.dataset.rg, b.dataset.ru); });
    } catch (e) { $("radBox").innerHTML = `<div class="empty">${esc(e.message)}</div>`; }
  }

  async function renderAudiobooksBody() {
    $("stageBadge").textContent = "mujRozhlas + LibriVox";
    $("stageBody").innerHTML = `<div class="loading">Načítám audioknihy Českého rozhlasu…</div>`;
    try {
      const data = await apiGet(`/api/audiobooks/home?kids=${state.kids}`);
      const sections = data.sections || [];
      $("stageBody").innerHTML = `
        <form class="search-row" id="lvForm">
          <input class="input" id="lvIn" placeholder="Hledat světové audioknihy na LibriVox (Sherlock, Verne, Alice)…" />
          <button class="btn btn-primary" type="submit" tabindex="0">🔍 LibriVox</button>
        </form>
        <div id="lvBox"></div>
        ${sections.map((sec) => `
          <h3 class="row-title" style="margin-top:16px;">${esc(sec.title)}</h3>
          <div class="grid-books">
            ${(sec.shows || []).map((sh) => `<button class="card" data-sh-id="${esc(sh.id)}" data-sh-t="${esc(sh.title)}" tabindex="0"><strong>🎧 ${esc(sh.title)}</strong><small style="color:#94a3b8;">${esc(sh.subtitle || "Český rozhlas")}</small></button>`).join("")}
          </div>`).join("")}`;
      $("stageBody").querySelectorAll("[data-sh-id]").forEach((b) => { b.onclick = () => openAudiobookShow(b.dataset.shId, b.dataset.shT); });
      $("lvForm").onsubmit = async (e) => {
        e.preventDefault();
        const q = $("lvIn").value.trim();
        if (!q) return;
        $("lvBox").innerHTML = `<div class="loading">Hledám na LibriVox…</div>`;
        const lv = await apiGet(`/api/audiobooks/librivox?q=${encodeURIComponent(q)}`).catch(() => ({ items: [] }));
        $("lvBox").innerHTML = `<div class="grid-books" style="margin-bottom:16px;">${(lv.items || []).map((b) => `<div class="card"><strong>🎙️ ${esc(b.title)}</strong><small style="color:#93c5fd;">${esc(b.author)}</small><small style="color:#94a3b8;">${esc(b.lang)} • ${esc(b.duration)}</small></div>`).join("") || '<div class="empty">Nic na LibriVox nenalezeno.</div>'}</div>`;
      };
    } catch (e) { $("stageBody").innerHTML = `<div class="empty">${esc(e.message)}</div>`; }
  }

  async function openAudiobookShow(id, title) {
    openModal(`🎧 ${title}`, `<div class="loading">Načítám epizody z mujRozhlas…</div>`);
    try {
      const data = await apiGet(`/api/audiobooks/show?id=${encodeURIComponent(id)}`);
      const eps = data.episodes || [];
      $("modalBody").innerHTML = `<div class="list-stack">${eps.map((ep) => `
        <button class="list-item" data-ep-u="${esc(ep.audio_url)}" data-ep-t="${esc(ep.title)}" tabindex="0">
          <div style="flex:1;min-width:0;"><strong>▶ ${esc(ep.title)}</strong>${ep.description ? `<small style="display:block;color:#94a3b8;margin-top:2px;">${esc(ep.description.slice(0, 150))}</small>` : ""}</div>
          <span class="q-tag">${ep.duration ? `${Math.round(ep.duration / 60)} min` : "MP3"}</span>
        </button>`).join("") || '<div class="empty">Žádné epizody.</div>'}</div>`;
      $("modalBody").querySelectorAll("[data-ep-u]").forEach((b) => { b.onclick = () => { playAudio(b.dataset.epT, title, b.dataset.epU); closeModal(); }; });
    } catch (e) { $("modalBody").innerHTML = `<div class="empty">${esc(e.message)}</div>`; }
  }

  function wireBookButtons(root) {
    root.querySelectorAll("[data-bk-url]").forEach((b) => {
      b.onclick = () => openBookFromUrl(b.dataset.bkT, b.dataset.bkA, b.dataset.bkUrl);
    });
    root.querySelectorAll("[data-ws-bk]").forEach((b) => {
      b.onclick = () => openBookFromWebshare(b.dataset.wsT, b.dataset.wsBk);
    });
    root.querySelectorAll("[data-kids-st]").forEach((b) => {
      b.onclick = () => {
        const st = PRVNI_CTENI_STORIES.find((x) => x.id === b.dataset.kidsSt);
        if (st) openBookDirect(st.id, st.title, st.author, st.paragraphs, [], true);
      };
    });
  }

  async function renderBooksBody(q = "") {
    $("stageBadge").textContent = `⭐ ${getStars()} hvězdiček • MLP + Webshare`;
    $("stageBody").innerHTML = `
      <form class="search-row" id="bkForm">
        <input class="input" id="bkIn" value="${esc(q)}" placeholder="Hledat knihu/autora (Čapek, Němcová, Bryndza, Verne)…" />
        <button class="btn btn-primary" type="submit" tabindex="0">🔍 Hledat knihy</button>
      </form>
      <h3 class="row-title">🎒 První čtení (Pro děti se slabikováním)</h3>
      <div class="grid-books" id="kidsBooksGrid" style="margin-bottom:18px;">
        ${PRVNI_CTENI_STORIES.map((s) => `<button class="card" data-kids-st="${esc(s.id)}" tabindex="0"><strong>${esc(s.title)}</strong><small style="color:#2dd4bf;">${esc(s.author)}</small></button>`).join("")}
      </div>
      <h3 class="row-title">📚 Městská knihovna v Praze &amp; Gutenberg (Zdarma)${state.wsToken ? " + Webshare EPUB" : ""}</h3>
      <div id="bkList"><div class="loading">Načítám knihovnu…</div></div>
    `;
    wireBookButtons($("kidsBooksGrid"));
    $("bkForm").onsubmit = (e) => { e.preventDefault(); renderBooksBody($("bkIn").value.trim()); };
    try {
      const [freeRes, wsRes] = await Promise.all([
        apiGet(`/api/books/search?q=${encodeURIComponent(q || (state.kids ? "pohádky" : "Čapek"))}`),
        state.wsToken && q ? apiPost("/api/webshare/search", { q, token: state.wsToken, category: "all" }).catch(() => ({ items: [] })) : Promise.resolve({ items: [] }),
      ]);
      const free = freeRes.items || [];
      const ws = (wsRes.items || []).filter((f) => f.isBook).slice(0, 8);
      $("bkList").innerHTML = `<div class="grid-books">
        ${free.map((b) => `<button class="card" data-bk-url="${esc(b.read_url)}" data-bk-t="${esc(b.title)}" data-bk-a="${esc(b.author)}" tabindex="0"><strong>📖 ${esc(b.title)}</strong><small style="color:#93c5fd;">✍️ ${esc(b.author)}</small><small style="color:#94a3b8;">${esc(b.source)}</small></button>`).join("")}
        ${ws.map((f) => `<button class="card" data-ws-bk="${esc(f.ident)}" data-ws-t="${esc(f.name)}" tabindex="0"><strong>☁️ ${esc(f.name)}</strong><small style="color:#86efac;">Webshare EPUB/TXT • ${esc(f.sizeLabel)}</small></button>`).join("")}
      </div>`;
      wireBookButtons($("bkList"));
    } catch (e) { $("bkList").innerHTML = `<div class="empty">${esc(e.message)}</div>`; }
  }

  // -------------------------------------------------------------------------
  // 2-Page E-Book Reader + Czech Syllabifier (Pro děti) + Czech MP3 TTS
  // -------------------------------------------------------------------------
  function syllabifyCzechWord(w) {
    if (w.length < 4) return w;
    // Simple Czech vowel-nucleus syllabification for beginner readers
    return w.replace(/([aeiouyáéěíóúůý])([bcčdďfghjklmnňpqrřsštťvwxzž])([aeiouyáéěíóúůý])/gi, "$1-$2$3")
            .replace(/([aeiouyáéěíóúůý])([bcčdďfghjklmnňpqrřsštťvwxzž])([bcčdďfghjklmnňpqrřsštťvwxzž][aeiouyáéěíóúůý])/gi, "$1$2-$3");
  }
  function syllabifyText(t) {
    return t.replace(/[A-Za-zÁČĎÉĚÍŇÓŘŠŤÚŮÝŽáčďéěíňóřšťúůýž]{4,}/g, syllabifyCzechWord);
  }

  function paginateBook(paras, charsPerCol = 1050) {
    const cols = [];
    let cur = [], len = 0;
    for (const p of paras) {
      if (cur.length && len + p.length > charsPerCol) { cols.push(cur); cur = []; len = 0; }
      cur.push(p); len += p.length;
    }
    if (cur.length) cols.push(cur);
    return cols.length ? cols : [["Kniha neobsahuje čitelný text."]];
  }

  function openBookDirect(id, title, author, paras, bookInfo, kidsDefault = false) {
    const r = state.reader;
    r.id = id; r.title = title; r.author = author; r.bookInfo = bookInfo || [];
    r.pages = paginateBook(paras);
    const saved = getSavedBooks().find((b) => b.id === id);
    r.pageIdx = saved ? Math.min(saved.pageIdx || 0, r.pages.length - 1) : 0;
    r.translated = false; r.translatedPages = {};
    r.kidsSyllables = kidsDefault || state.kids;
    $("readerTitle").textContent = `${title}${author ? ` — ${author}` : ""}`;
    $("readerKidsBtn").textContent = r.kidsSyllables ? "🎒 Slabiky: ZAP" : "🎒 Slabiky: VYP";
    $("readerOverlay").classList.remove("hidden");
    renderReaderSpread();
    $("readerPaper").focus();
  }

  async function openBookFromUrl(title, author, url) {
    showToast("✨ AI Sazeč připravuje knihu…", 2500);
    try {
      const d = await apiGet(`/api/books/read?url=${encodeURIComponent(url)}`);
      openBookDirect("url:" + url, title, author, d.paragraphs || [], d.book_info || []);
    } catch (e) { showToast(e.message, 4500); }
  }

  async function openBookFromWebshare(title, ident) {
    showToast("☁️ Stahuji a sázím EPUB/TXT z Webshare…", 3000);
    try {
      const d = await apiPost("/api/webshare/read_book", { ident, token: state.wsToken });
      openBookDirect("ws:" + ident, title, "Webshare", d.paragraphs || [], d.book_info || []);
    } catch (e) { showToast(e.message, 4500); }
  }

  function isTwoPage() { return window.innerWidth > 900; }

  function renderReaderSpread() {
    const r = state.reader;
    const step = isTwoPage() ? 2 : 1;
    const leftIdx = r.pageIdx;
    const rightIdx = step === 2 && leftIdx + 1 < r.pages.length ? leftIdx + 1 : -1;
    const fmt = (arr) => arr.map((p) => `<p>${esc(r.kidsSyllables ? syllabifyText(p) : p)}</p>`).join("");
    const leftParas = (r.translated && r.translatedPages[leftIdx]) || r.pages[leftIdx] || [];
    const rightParas = rightIdx >= 0 ? ((r.translated && r.translatedPages[rightIdx]) || r.pages[rightIdx] || []) : null;

    $("readerPageInfo").textContent = rightIdx >= 0
      ? `Strany ${leftIdx + 1}–${rightIdx + 1} / ${r.pages.length}${r.translated ? " • CZ" : ""}`
      : `Strana ${leftIdx + 1} / ${r.pages.length}${r.translated ? " • CZ" : ""}`;
    $("readerSpread").style.fontSize = `${r.fontSize}px`;
    $("readerSpread").innerHTML = `
      <div class="reader-page-col">${fmt(leftParas)}</div>
      ${rightParas ? `<div class="reader-page-col">${fmt(rightParas)}</div>` : ""}
    `;
    $("readerPaper").scrollTop = 0;
    saveBookProgress({ id: r.id, title: r.title, author: r.author, pageIdx: r.pageIdx, total: r.pages.length });
  }

  function stopSpeaking() {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    if (state.ttsAudio) { state.ttsAudio.pause(); state.ttsAudio = null; }
    state.ttsQueue = [];
    state.reader.speaking = false;
    $("readerSpeakBtn").textContent = "🎙️ Číst nahlas";
  }

  function turnReaderPage(delta) {
    stopSpeaking();
    const r = state.reader;
    const step = isTwoPage() ? 2 : 1;
    const next = Math.max(0, Math.min(r.pages.length - 1, r.pageIdx + delta * step));
    if (next !== r.pageIdx) {
      if (delta > 0 && (state.kids || r.kidsSyllables)) addStars(1);
      r.pageIdx = next;
      renderReaderSpread();
      if (r.translated && !r.translatedPages[next]) translateVisiblePages();
    }
  }

  async function translateVisiblePages() {
    const r = state.reader;
    const idxs = isTwoPage() && r.pageIdx + 1 < r.pages.length ? [r.pageIdx, r.pageIdx + 1] : [r.pageIdx];
    showToast("🌐 AI Překladač překládá do češtiny…", 2000);
    try {
      for (const idx of idxs) {
        const res = await apiPost("/api/books/translate", { texts: r.pages[idx] || [] });
        r.translatedPages[idx] = res.translations || r.pages[idx];
      }
      r.translated = true;
      renderReaderSpread();
    } catch (e) { showToast(e.message, 4000); }
  }

  function splitSpeechBeats(text) {
    const out = [];
    const parts = text.split(/(?:…\s+|\s+[–—-]\s+|(?<=[.!?])\s+)/);
    let buf = "";
    for (const p of parts) {
      const s = p.trim();
      if (!s) continue;
      if ((buf + " " + s).length > 165 && buf) { out.push(buf); buf = s; }
      else buf = buf ? buf + " " + s : s;
    }
    if (buf) out.push(buf);
    return out;
  }

  function toggleReaderSpeak() {
    if (state.reader.speaking) { stopSpeaking(); return; }
    const r = state.reader;
    const paras = (r.translated && r.translatedPages[r.pageIdx]) || r.pages[r.pageIdx] || [];
    const chunks = splitSpeechBeats(paras.join(" "));
    if (!chunks.length) return;
    state.reader.speaking = true;
    state.ttsQueue = chunks;
    $("readerSpeakBtn").textContent = "⏹ Stop čtení";

    const playNext = () => {
      if (!state.reader.speaking || !state.ttsQueue.length) { stopSpeaking(); return; }
      const chunk = state.ttsQueue.shift();
      const a = new Audio(`/api/tts?text=${encodeURIComponent(chunk)}`);
      a.playbackRate = 0.92;
      state.ttsAudio = a;
      a.onended = () => setTimeout(playNext, 260);
      a.onerror = () => setTimeout(playNext, 150);
      a.play().catch(() => { stopSpeaking(); showToast("Prohlížeč vyžaduje kliknutí pro zvuk."); });
    };
    playNext();
  }

  function closeReader() { stopSpeaking(); $("readerOverlay").classList.add("hidden"); }

  // -------------------------------------------------------------------------
  // TAB 4 (Adult): 🔖 Moje | TAB 4 (Kids): 🎮 Hry (Pexeso on TV Remote!)
  // -------------------------------------------------------------------------
  function renderMyLibrary() {
    $("stageTitle").textContent = `🔖 Moje (${activeProfile().name})`;
    $("stageBadge").textContent = `⭐ ${getStars()} čtenářských hvězdiček`;
    $("stageActions").innerHTML = "";
    const hist = getHistory(), favs = getFavorites(), books = getSavedBooks();
    const favSection = `
      <div class="row-section" id="myFavsSection">
        <h3 class="row-title">❤️ Oblíbené filmy &amp; seriály (${favs.length})</h3>
        ${favs.length ? `<div class="h-rail">${favs.map((it) => posterCardHtml(it)).join("")}</div>` : '<div class="empty">Přidej si filmy kliknutím na ❤️ v detailu.</div>'}
      </div>`;
    const histSection = `
      <div class="row-section">
        <h3 class="row-title">⏱️ Pokračovat ve sledování (${hist.length})</h3>
        ${hist.length ? `<div class="h-rail">${hist.map((it) => posterCardHtml(it)).join("")}</div>` : '<div class="empty">Zatím nic rozkoukaného.</div>'}
      </div>`;
    $("stageBody").innerHTML = `
      ${state.myFocusFavs ? favSection + histSection : histSection + favSection}
      <div class="row-section">
        <h3 class="row-title">📖 Rozečtené knihy (${books.length})</h3>
        ${books.length ? `<div class="list-stack">${books.map((b) => `<div class="list-item"><div><strong>📖 ${esc(b.title)}</strong><small style="display:block;color:#94a3b8;">${esc(b.author)} • Strana ${(b.pageIdx || 0) + 1} / ${b.total || "?"}</small></div><span class="q-tag">${Math.round(((b.pageIdx || 0) + 1) / Math.max(1, b.total || 1) * 100)} %</span></div>`).join("")}</div>` : '<div class="empty">Otevři libovolnou knihu v 🎧 Audio → 📚 Knihy.</div>'}
      </div>`;
    wirePosterCards($("stageBody"));
  }

  function renderKidsGames() {
    $("stageTitle").textContent = "🎮 Pohádkové Pexeso (ovladačem i dotykem)";
    $("stageBadge").textContent = `⭐ ${getStars()} hvězdiček`;
    $("stageActions").innerHTML = `<button class="btn btn-primary" id="pexRestart" tabindex="0">🔄 Nová hra</button>`;
    const icons = ["🦁", "🦄", "🐸", "🐼", "🦊", "🐙", "🦋", "🚀"];
    const deck = [...icons, ...icons].sort(() => Math.random() - 0.5);
    let flipped = [], matched = new Set(), moves = 0;

    const draw = () => {
      $("stageBody").innerHTML = `
        <div style="text-align:center;margin-bottom:8px;color:#93c5fd;font-weight:700;">Najdi všechny dvojice! Tahy: ${moves} • Nalezeno: ${matched.size / 2} / 8</div>
        <div class="pexeso-grid">
          ${deck.map((ic, i) => {
            const isOpen = flipped.includes(i) || matched.has(i);
            return `<button class="pexeso-tile ${matched.has(i) ? "matched" : isOpen ? "open" : ""}" data-px="${i}" tabindex="0">${isOpen ? ic : "❓"}</button>`;
          }).join("")}
        </div>`;
      $("stageBody").querySelectorAll("[data-px]").forEach((b) => {
        b.onclick = () => {
          const i = Number(b.dataset.px);
          if (flipped.length >= 2 || flipped.includes(i) || matched.has(i)) return;
          flipped.push(i);
          draw();
          if (flipped.length === 2) {
            moves++;
            const [a, c] = flipped;
            if (deck[a] === deck[c]) {
              matched.add(a); matched.add(c); flipped = [];
              if (matched.size === deck.length) { addStars(5); showToast("🎉 Vyhrál jsi! +5 hvězdiček ⭐", 5000); }
              setTimeout(draw, 250);
            } else {
              setTimeout(() => { flipped = []; draw(); }, 750);
            }
          }
        };
      });
    };
    $("pexRestart").onclick = renderKidsGames;
    draw();
  }

  // -------------------------------------------------------------------------
  // TAB 5: ⚙️ Systém / 🔒 Rodič (Profiles, Webshare, PIN, Custom M3U, Downloads)
  // -------------------------------------------------------------------------
  function md5cycle(x, k) {
    let [a, b, c, d] = x;
    const cmn = (q, a, b, x, s, t) => { a = (((a + q) | 0) + ((x + t) | 0)) | 0; return (((a << s) | (a >>> (32 - s))) + b) | 0; };
    const ff = (a, b, c, d, x, s, t) => cmn((b & c) | (~b & d), a, b, x, s, t);
    const gg = (a, b, c, d, x, s, t) => cmn((b & d) | (c & ~d), a, b, x, s, t);
    const hh = (a, b, c, d, x, s, t) => cmn(b ^ c ^ d, a, b, x, s, t);
    const ii = (a, b, c, d, x, s, t) => cmn(c ^ (b | ~d), a, b, x, s, t);
    a = ff(a, b, c, d, k[0], 7, -680876936); d = ff(d, a, b, c, k[1], 12, -389564586); c = ff(c, d, a, b, k[2], 17, 606105819); b = ff(b, c, d, a, k[3], 22, -1044525330);
    a = ff(a, b, c, d, k[4], 7, -176418897); d = ff(d, a, b, c, k[5], 12, 1200080426); c = ff(c, d, a, b, k[6], 17, -1473231341); b = ff(b, c, d, a, k[7], 22, -45705983);
    a = ff(a, b, c, d, k[8], 7, 1770035416); d = ff(d, a, b, c, k[9], 12, -1958414417); c = ff(c, d, a, b, k[10], 17, -42063); b = ff(b, c, d, a, k[11], 22, -1990404162);
    a = ff(a, b, c, d, k[12], 7, 1804603682); d = ff(d, a, b, c, k[13], 12, -40341101); c = ff(c, d, a, b, k[14], 17, -1502002290); b = ff(b, c, d, a, k[15], 22, 1236535329);
    a = gg(a, b, c, d, k[1], 5, -165796510); d = gg(d, a, b, c, k[6], 9, -1069501632); c = gg(c, d, a, b, k[11], 14, 643717713); b = gg(b, c, d, a, k[0], 20, -373897302);
    a = gg(a, b, c, d, k[5], 5, -701558691); d = gg(d, a, b, c, k[10], 9, 38016083); c = gg(c, d, a, b, k[15], 14, -660478335); b = gg(b, c, d, a, k[4], 20, -405537848);
    a = gg(a, b, c, d, k[9], 5, 568446438); d = gg(d, a, b, c, k[14], 9, -1019803690); c = gg(c, d, a, b, k[3], 14, -187363961); b = gg(b, c, d, a, k[8], 20, 1163531501);
    a = gg(a, b, c, d, k[13], 5, -1444681467); d = gg(d, a, b, c, k[2], 9, -51403784); c = gg(c, d, a, b, k[7], 14, 1735328473); b = gg(b, c, d, a, k[12], 20, -1926607734);
    a = hh(a, b, c, d, k[5], 4, -378558); d = hh(d, a, b, c, k[8], 11, -2022574463); c = hh(c, d, a, b, k[11], 16, 1839030562); b = hh(b, c, d, a, k[14], 23, -35309556);
    a = hh(a, b, c, d, k[1], 4, -1530992060); d = hh(d, a, b, c, k[4], 11, 1272893353); c = hh(c, d, a, b, k[7], 16, -155497632); b = hh(b, c, d, a, k[10], 23, -1094730640);
    a = hh(a, b, c, d, k[13], 4, 681279174); d = hh(d, a, b, c, k[0], 11, -358537222); c = hh(c, d, a, b, k[3], 16, -722521979); b = hh(b, c, d, a, k[6], 23, 76029189);
    a = hh(a, b, c, d, k[9], 4, -640364487); d = hh(d, a, b, c, k[12], 11, -421815835); c = hh(c, d, a, b, k[15], 16, 530742520); b = hh(b, c, d, a, k[2], 23, -995338651);
    a = ii(a, b, c, d, k[0], 6, -198630844); d = ii(d, a, b, c, k[7], 10, 1126891415); c = ii(c, d, a, b, k[14], 15, -1416354905); b = ii(b, c, d, a, k[5], 21, -57434055);
    a = ii(a, b, c, d, k[12], 6, 1700485571); d = ii(d, a, b, c, k[3], 10, -1894986606); c = ii(c, d, a, b, k[10], 15, -1051523); b = ii(b, c, d, a, k[1], 21, -2054922799);
    a = ii(a, b, c, d, k[8], 6, 1873313359); d = ii(d, a, b, c, k[15], 10, -30611744); c = ii(c, d, a, b, k[6], 15, -1560198380); b = ii(b, c, d, a, k[13], 21, 1309151649);
    a = ii(a, b, c, d, k[4], 6, -145523070); d = ii(d, a, b, c, k[11], 10, -1120210379); c = ii(c, d, a, b, k[2], 15, 718787259); b = ii(b, c, d, a, k[9], 21, -343485551);
    x[0] = (a + x[0]) | 0; x[1] = (b + x[1]) | 0; x[2] = (c + x[2]) | 0; x[3] = (d + x[3]) | 0;
  }
  function md5Bytes(bytes) {
    const n = bytes.length, s4 = [1732584193, -271733879, -1732584194, 271733878], blk = new Int32Array(16);
    let i = 0;
    for (; i + 64 <= n; i += 64) { for (let j = 0; j < 16; j++) { const o = i + j * 4; blk[j] = bytes[o] | (bytes[o + 1] << 8) | (bytes[o + 2] << 16) | (bytes[o + 3] << 24); } md5cycle(s4, blk); }
    const tail = new Uint8Array(128), rem = n - i; tail.set(bytes.subarray(i), 0); tail[rem] = 0x80;
    const tl = rem < 56 ? 64 : 128, bl = n * 8;
    tail[tl - 8] = bl & 0xff; tail[tl - 7] = (bl >>> 8) & 0xff; tail[tl - 6] = (bl >>> 16) & 0xff; tail[tl - 5] = (bl >>> 24) & 0xff;
    for (let off = 0; off < tl; off += 64) { for (let j = 0; j < 16; j++) { const o = off + j * 4; blk[j] = tail[o] | (tail[o + 1] << 8) | (tail[o + 2] << 16) | (tail[o + 3] << 24); } md5cycle(s4, blk); }
    const out = new Uint8Array(16);
    for (let j = 0; j < 4; j++) { out[j * 4] = s4[j] & 0xff; out[j * 4 + 1] = (s4[j] >>> 8) & 0xff; out[j * 4 + 2] = (s4[j] >>> 16) & 0xff; out[j * 4 + 3] = (s4[j] >>> 24) & 0xff; }
    return out;
  }
  function concatU8(...arrs) { const out = new Uint8Array(arrs.reduce((s, a) => s + a.length, 0)); let o = 0; for (const a of arrs) { out.set(a, o); o += a.length; } return out; }
  function md5Crypt(password, salt) {
    const enc = new TextEncoder(), pw = enc.encode(password), s = enc.encode(salt.slice(0, 8)), magic = enc.encode("$1$");
    let alt = md5Bytes(concatU8(pw, s, pw));
    const ip = [pw, magic, s];
    for (let pl = pw.length; pl > 0; pl -= 16) ip.push(alt.subarray(0, Math.min(16, pl)));
    for (let i = pw.length; i > 0; i >>= 1) ip.push(i & 1 ? new Uint8Array([0]) : pw.subarray(0, 1));
    let f = md5Bytes(concatU8(...ip));
    for (let i = 0; i < 1000; i++) { const p = [i & 1 ? pw : f]; if (i % 3) p.push(s); if (i % 7) p.push(pw); p.push(i & 1 ? f : pw); f = md5Bytes(concatU8(...p)); }
    const itoa = "./0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
    const to64 = (v, n) => { let r = ""; while (--n >= 0) { r += itoa[v & 0x3f]; v >>>= 6; } return r; };
    return `$1$${salt.slice(0, 8)}$${to64((f[0] << 16) | (f[6] << 8) | f[12], 4)}${to64((f[1] << 16) | (f[7] << 8) | f[13], 4)}${to64((f[2] << 16) | (f[8] << 8) | f[14], 4)}${to64((f[3] << 16) | (f[9] << 8) | f[15], 4)}${to64((f[4] << 16) | (f[10] << 8) | f[5], 4)}${to64(f[11], 2)}`;
  }
  async function sha1Hex(str) {
    const buf = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(str));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  function renderSystem() {
    $("stageTitle").textContent = state.kids ? "🔒 Rodičovská zóna" : "⚙️ Systém & Nastavení";
    $("stageBadge").textContent = "100% bez NASu • Cloudflare Edge";
    $("stageActions").innerHTML = "";
    if (state.kids) {
      $("stageBody").innerHTML = `
        <div class="box" style="max-width:440px;">
          <h2>🔒 Odemknout Dětský režim</h2>
          <p>Zadej rodičovský PIN (výchozí <code>1234</code>):</p>
          <form id="unlockForm" class="search-row"><input class="input" id="unlockPin" type="password" inputmode="numeric" placeholder="PIN" required /><button class="btn btn-primary" type="submit" tabindex="0">Odemknout</button></form>
        </div>`;
      $("unlockForm").onsubmit = (e) => {
        e.preventDefault();
        if ($("unlockPin").value.trim() === state.pin) {
          state.kids = false;
          localStorage.setItem("kek_w_kids", "0");
          renderRail();
          switchTab("home");
          showToast("🔓 Dětský režim odemčen.");
        } else showToast("Nesprávný PIN.");
      };
      return;
    }

    $("stageBody").innerHTML = `
      <div class="settings-grid">
        <div class="box">
          <h2>☁️ Vlastní Webshare účet</h2>
          <p>Token je uložen <strong>jen v tomto prohlížeči</strong>. Žádná data nejdou na žádný cizí NAS.</p>
          ${state.wsToken
            ? `<p style="color:#86efac;font-weight:700;">✅ Přihlášen jako: ${esc(state.wsUser)}</p><button class="btn btn-secondary" id="wsOutBtn" tabindex="0">Odhlásit Webshare</button>`
            : `<form id="wsInForm"><div class="field"><label>Uživatel / e-mail</label><input class="input" id="wsU" required value="${esc(state.wsUser)}" /></div><div class="field"><label>Heslo</label><input class="input" id="wsP" type="password" required /></div><button class="btn btn-primary" type="submit" tabindex="0">Přihlásit Webshare</button></form>`}
        </div>
        <div class="box">
          <h2>👨‍👩‍👧 Vlastní profily &amp; Rodičovský PIN</h2>
          <p>Profily a knihovna se ukládají <strong>jen v tomto zařízení</strong>. Každý návštěvník má svou čistou šablonu.</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
            <button class="btn btn-primary" id="sysProfEditBtn" tabindex="0">✏️ Upravit / přidat profily</button>
            <button class="btn btn-secondary" id="sysKidsBtn" tabindex="0">👶 Zapnout Dětský režim</button>
          </div>
          <form id="pinForm" class="search-row" style="margin-bottom:12px;">
            <input class="input" id="newPinInp" type="password" inputmode="numeric" minlength="4" maxlength="8" placeholder="Nový rodičovský PIN (4–8 číslic)" required />
            <button class="btn btn-secondary" type="submit" tabindex="0">🔒 Uložit PIN</button>
          </form>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <button class="btn btn-secondary" id="exportBackupBtn" type="button" tabindex="0">⬇️ Stáhnout zálohu (.json)</button>
            <button class="btn btn-secondary" id="importBackupBtn" type="button" tabindex="0">⬆️ Nahrát zálohu</button>
            <input type="file" id="importBackupFile" accept=".json,application/json" style="display:none;" />
          </div>
        </div>
        <div class="box">
          <h2>🚀 Real-Debrid / AllDebrid / TorBox (4K HDR)</h2>
          <p>Volitelný prémiový zdroj pro 4K HDR / Dolby Vision filmy i s CZ/SK stopou. Klíč zůstává <strong>jen v tomto prohlížeči</strong>.</p>
          <form id="debridForm">
            <div class="field">
              <label>Poskytovatel</label>
              <select class="input" id="debridProv">
                <option value="realdebrid" ${state.debridProvider === "realdebrid" ? "selected" : ""}>Real-Debrid</option>
                <option value="alldebrid" ${state.debridProvider === "alldebrid" ? "selected" : ""}>AllDebrid</option>
                <option value="torbox" ${state.debridProvider === "torbox" ? "selected" : ""}>TorBox</option>
              </select>
            </div>
            <div class="field">
              <label>API klíč</label>
              <input class="input" id="debridKeyInp" type="password" value="${esc(state.debridKey)}" placeholder="Vlož vlastní API klíč…" />
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn btn-primary" type="submit" tabindex="0">💾 Uložit Debrid</button>
              ${state.debridKey ? `<button class="btn btn-secondary" type="button" id="debridClearBtn" tabindex="0">Odpojit</button>` : ""}
            </div>
          </form>
        </div>
        <div class="box">
          <h2>📺 Vlastní TV stream &amp; M3U / IPTV playlist</h2>
          <form id="m3uImportForm" style="margin-bottom:14px;">
            <div class="field"><label>Importovat celý M3U playlist z URL (až 200 stanic)</label><input class="input" id="m3uPlaylistUrl" placeholder="https://.../playlist.m3u" required /></div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn btn-primary" type="submit" tabindex="0">📥 Importovat celý playlist</button>
              ${state.customM3u.length ? `<button class="btn btn-secondary" type="button" id="m3uClearBtn" tabindex="0">🗑️ Smazat vlastní (${state.customM3u.length})</button>` : ""}
            </div>
          </form>
          <form id="m3uForm">
            <div class="field"><label>Nebo přidat jednu HLS / M3U8 stanici</label><input class="input" id="m3uName" placeholder="Název stanice (např. Moje TV)" required /></div>
            <div class="field"><input class="input" id="m3uUrl" placeholder="https://.../stream.m3u8" required /></div>
            <button class="btn btn-secondary" type="submit" tabindex="0">+ Přidat do Živé TV</button>
          </form>
        </div>
        <div class="box">
          <h2>📲 Sdílet KEK Cinema &amp; 🐛 Zpětná vazba (QR kódy)</h2>
          <p>Naskenuj fotoaparátem v mobilu — pro rychlé stažení aplikace nebo odeslání chyby či návrhu i s fotkou:</p>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin-top:10px;">
            <div style="background:#0f1422;border:1px solid rgba(56,189,248,.35);border-radius:14px;padding:12px;display:flex;gap:12px;align-items:center;">
              <img src="https://api.qrserver.com/v1/create-qr-code/?size=160x160&amp;margin=6&amp;data=https%3A%2F%2Fgithub.com%2Fkkarloss1986%2Fkek-cinema%23readme" alt="QR Sdílet KEK Cinema" style="width:92px;height:92px;border-radius:10px;background:#fff;flex-shrink:0;" />
              <div><strong>📲 Sdílet &amp; stáhnout</strong><div style="font-size:12px;color:#94a3b8;margin-top:4px;">Pošli známým — naskenují QR a vyberou si verzi pro své zařízení.</div></div>
            </div>
            <div style="background:#0f1422;border:1px solid rgba(129,140,248,.35);border-radius:14px;padding:12px;display:flex;gap:12px;align-items:center;">
              <img src="https://api.qrserver.com/v1/create-qr-code/?size=160x160&amp;margin=6&amp;data=${encodeURIComponent(`https://tv.kekcinema.workers.dev/feedback?v=3.4.17&os=${window.tizen ? "Samsung Tizen" : "Web TV"}`)}" alt="QR Zpětná vazba" style="width:92px;height:92px;border-radius:10px;background:#fff;flex-shrink:0;" />
              <div><strong>🐛 Chyba / 💡 Návrh</strong><div style="font-size:12px;color:#94a3b8;margin-top:4px;">Napiš připomínku, návrh na vylepšení nebo nahlas chybu i s fotkou.</div><a href="https://tv.kekcinema.workers.dev/feedback?v=3.4.17&amp;os=${window.tizen ? "Samsung+Tizen" : "Web+TV"}" target="_blank" rel="noopener" style="display:inline-block;margin-top:6px;font-size:12px;color:#818cf8;">Otevřít formulář ↗</a></div>
            </div>
          </div>
        </div>
        <div class="box">
          <h2>📦 Nativní aplikace (4K HDR, MKV, AI Režisér)</h2>
          <p>Pro Android TV, mobily, Windows a Linux stáhni nativní aplikaci s automatickými aktualizacemi (v3.4.17):</p>
          <div class="list-stack">
            <a class="list-item" href="https://github.com/kkarloss1986/kek-cinema/releases/latest" target="_blank" rel="noopener"><div><strong>📺 Stáhnout KEK Cinema (Android / Win / Linux / Samsung)</strong><small style="display:block;color:#94a3b8;">GitHub Releases • v3.4.17</small></div><span class="q-tag">Otevřít ↗</span></a>
            <a class="list-item" href="https://github.com/kkarloss1986/kek-cinema" target="_blank" rel="noopener"><div><strong>📖 Přehled verzí podle OS</strong><small style="display:block;color:#94a3b8;">github.com/kkarloss1986/kek-cinema</small></div><span class="q-tag">Otevřít ↗</span></a>
          </div>
        </div>
      </div>`;

    if ($("wsOutBtn")) $("wsOutBtn").onclick = () => { state.wsToken = ""; localStorage.removeItem("kek_web_ws_token"); showToast("Webshare odhlášen."); renderSystem(); };
    if ($("wsInForm")) $("wsInForm").onsubmit = async (e) => {
      e.preventDefault();
      const user = $("wsU").value.trim(), pass = $("wsP").value;
      try {
        const s = await apiPost("/api/webshare/salt", { username: user });
        if (s.status !== "OK" || !s.salt) throw new Error(s.message || "Uživatel nenalezen.");
        const h = await sha1Hex(md5Crypt(pass, s.salt));
        const l = await apiPost("/api/webshare/login", { username: user, password_hash: h });
        if (l.status !== "OK" || !l.token) throw new Error(l.message || "Špatné heslo.");
        state.wsUser = user; state.wsToken = l.token;
        localStorage.setItem("kek_web_ws_user", user); localStorage.setItem("kek_web_ws_token", l.token);
        showToast("✅ Webshare přihlášen!"); renderSystem();
      } catch (err) { showToast(`Chyba: ${err.message}`, 4500); }
    };
    $("sysProfEditBtn").onclick = () => openProfilePicker(true);
    $("sysKidsBtn").onclick = () => { state.kids = true; localStorage.setItem("kek_w_kids", "1"); renderRail(); switchTab("home"); };
    $("pinForm").onsubmit = (e) => {
      e.preventDefault();
      const np = $("newPinInp").value.trim();
      if (!/^\d{4,8}$/.test(np)) { showToast("PIN musí mít 4 až 8 číslic."); return; }
      state.pin = np;
      localStorage.setItem("kek_w_pin", np);
      $("newPinInp").value = "";
      showToast("🔒 Rodičovský PIN změněn.");
    };
    $("exportBackupBtn").onclick = exportUserBackup;
    $("importBackupBtn").onclick = () => $("importBackupFile").click();
    $("importBackupFile").onchange = (e) => {
      const f = e.target.files?.[0];
      if (f) importUserBackup(f);
      e.target.value = "";
    };
    $("debridForm").onsubmit = (e) => {
      e.preventDefault();
      state.debridProvider = $("debridProv").value;
      state.debridKey = $("debridKeyInp").value.trim();
      localStorage.setItem("kek_w_debrid_prov", state.debridProvider);
      localStorage.setItem("kek_w_debrid_key", state.debridKey);
      showToast(state.debridKey ? `✅ ${state.debridProvider.toUpperCase()} klíč uložen!` : "Debrid klíč vymazán.");
      renderSystem();
    };
    if ($("debridClearBtn")) $("debridClearBtn").onclick = () => {
      state.debridKey = "";
      localStorage.removeItem("kek_w_debrid_key");
      showToast("Debrid odpojen.");
      renderSystem();
    };
    $("m3uImportForm").onsubmit = async (e) => {
      e.preventDefault();
      const u = $("m3uPlaylistUrl").value.trim();
      if (!u.startsWith("http")) return;
      showToast("📥 Načítám M3U playlist…", 2500);
      try {
        const res = await apiGet(`/api/livetv/import_m3u?url=${encodeURIComponent(u)}`);
        const existingUrls = new Set(state.customM3u.map((c) => c.stream_url));
        let added = 0;
        for (const ch of res.channels || []) {
          if (!existingUrls.has(ch.stream_url)) { state.customM3u.push(ch); existingUrls.add(ch.stream_url); added++; }
        }
        saveJson("kek_w_m3u", state.customM3u);
        showToast(`✅ Přidáno ${added} TV stanic do Živé TV!`);
        $("m3uPlaylistUrl").value = "";
        renderSystem();
      } catch (err) { showToast(err.message, 4500); }
    };
    if ($("m3uClearBtn")) $("m3uClearBtn").onclick = () => {
      if (!confirm("Smazat všechny vlastní / importované M3U stanice?")) return;
      state.customM3u = [];
      saveJson("kek_w_m3u", []);
      showToast("🗑️ Vlastní M3U stanice smazány.");
      renderSystem();
    };
    $("m3uForm").onsubmit = (e) => {
      e.preventDefault();
      const name = $("m3uName").value.trim(), url = $("m3uUrl").value.trim();
      if (!name || !url.startsWith("http")) return;
      state.customM3u.push({ id: "custom_" + Date.now(), name, stream_url: url, quality: "M3U", description: "Vlastní stream", custom: true });
      saveJson("kek_w_m3u", state.customM3u);
      showToast(`✅ Stanice ${name} přidána do Živé TV!`);
      $("m3uName").value = ""; $("m3uUrl").value = "";
    };
  }

  // -------------------------------------------------------------------------
  // Main Tab Switcher & Global Control Bindings
  // -------------------------------------------------------------------------
  function switchTab(tab, arg = "") {
    state.tab = tab;
    renderRail();
    if (tab === "home") renderHome();
    else if (tab === "search") renderSearch(arg);
    else if (tab === "livetv") renderLiveTv();
    else if (tab === "audio") renderAudioHub();
    else if (tab === "books") renderBooksHub();
    else if (tab === "my") renderMyLibrary();
    else if (tab === "games") renderKidsGames();
    else if (tab === "system") renderSystem();
  }

  $("kidsToggleBtn").onclick = () => {
    if (state.kids) { switchTab("system"); return; }
    state.kids = true;
    localStorage.setItem("kek_w_kids", "1");
    renderRail();
    switchTab("home");
  };
  $("audioCloseBtn").onclick = closeAudio;
  $("videoCloseBtn").onclick = closeVideo;
  $("videoFsBtn").onclick = () => { const v = $("videoEl"); if (v.requestFullscreen) v.requestFullscreen().catch(() => {}); };
  if ($("videoAvPlayBtn")) {
    $("videoAvPlayBtn").onclick = () => {
      const u = _activeVideoCtx?.url || $("videoEl")?.currentSrc || $("videoEl")?.src || "";
      if (!window.KekTizenAvPlay || !window.KekTizenAvPlay.isSupported()) { showToast("Samsung AVPlay je dostupný jen přímo v Tizen TV aplikaci."); return; }
      $("videoEl")?.pause();
      window.KekTizenAvPlay.open(u, { title: _activeVideoCtx?.title || "KEK Cinema", onReady: () => showToast("📺 Přehrává se přes Samsung HW AVPlay (4K/MKV)"), onError: (e) => showToast("AVPlay chyba: " + e) });
    };
  }
  if ($("videoVrBtn")) {
    $("videoVrBtn").onclick = () => {
      const v = $("videoEl");
      if (!window.KekVrCinema) {
        showToast("VR modul se ještě načítá, zkus to za sekundu.");
        return;
      }
      window.KekVrCinema.open(v, {
        title: _activeVideoCtx?.title || $("videoTitle")?.textContent || "KEK Cinema VR",
      });
    };
  }
  if ($("videoLoopBtn")) {
    $("videoLoopBtn").onclick = () => {
      const v = $("videoEl");
      if (!v) return;
      v.loop = !v.loop;
      $("videoLoopBtn").textContent = v.loop ? "🔁 Opakovat: ZAP" : "🔁 Opakovat";
      $("videoLoopBtn").classList.toggle("btn-primary", v.loop);
    };
  }
  $("videoPrevChBtn").onclick = () => { if (state.tvChannels.length) playLiveChannelByIndex((state.activeVideoIdx - 1 + state.tvChannels.length) % state.tvChannels.length); };
  $("videoNextChBtn").onclick = () => { if (state.tvChannels.length) playLiveChannelByIndex((state.activeVideoIdx + 1) % state.tvChannels.length); };

  $("readerCloseBtn").onclick = closeReader;
  $("readerPrevBtn").onclick = () => turnReaderPage(-1);
  $("readerNextBtn").onclick = () => turnReaderPage(1);
  $("readerThemeBtn").onclick = () => {
    const r = state.reader;
    r.themeIdx = (r.themeIdx + 1) % THEMES.length;
    $("readerPaper").className = `reader-paper ${THEMES[r.themeIdx].cls}`;
    $("readerThemeBtn").textContent = THEMES[r.themeIdx].label;
  };
  $("readerKidsBtn").onclick = () => {
    state.reader.kidsSyllables = !state.reader.kidsSyllables;
    $("readerKidsBtn").textContent = state.reader.kidsSyllables ? "🎒 Slabiky: ZAP" : "🎒 Slabiky: VYP";
    renderReaderSpread();
  };
  $("readerFontMinusBtn").onclick = () => { state.reader.fontSize = Math.max(14, state.reader.fontSize - 2); renderReaderSpread(); };
  $("readerFontPlusBtn").onclick = () => { state.reader.fontSize = Math.min(32, state.reader.fontSize + 2); renderReaderSpread(); };
  $("readerTranslateBtn").onclick = () => {
    if (state.reader.translated) { state.reader.translated = false; renderReaderSpread(); }
    else translateVisiblePages();
  };
  $("readerSpeakBtn").onclick = toggleReaderSpeak;
  $("readerInfoBtn").onclick = () => {
    const info = state.reader.bookInfo;
    openModal(`ℹ️ Info o knize & tiráž — ${state.reader.title}`, info.length
      ? `<div class="list-stack">${info.map((l) => `<p style="margin:0 0 6px;color:#cbd5e1;">${esc(l)}</p>`).join("")}</div>`
      : `<p style="color:#94a3b8;">Kniha neobsahovala samostatnou tiráž.</p>`);
  };

  // Automatically attach left/right scroll arrows & Shift+wheel scrolling to every .h-rail (Web/PC + Tizen)
  function enhanceHorizontalRails(root) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll(".h-rail").forEach((rail) => {
      if (rail.dataset.arrowsAttached === "1") return;
      rail.dataset.arrowsAttached = "1";
      const wrap = document.createElement("div");
      wrap.className = "h-rail-wrap";
      rail.parentNode.insertBefore(wrap, rail);
      wrap.appendChild(rail);

      const mkBtn = (cls, label, dir) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = `h-rail-arrow ${cls} hidden`;
        b.setAttribute("aria-label", label);
        b.setAttribute("tabindex", "-1");
        b.textContent = dir < 0 ? "‹" : "›";
        b.onclick = (ev) => {
          ev.stopPropagation();
          const step = Math.max(260, Math.round(rail.clientWidth * 0.72));
          rail.scrollBy({ left: dir * step, behavior: "smooth" });
        };
        return b;
      };
      const leftBtn = mkBtn("left", "Posunout doleva", -1);
      const rightBtn = mkBtn("right", "Posunout doprava", 1);
      wrap.appendChild(leftBtn);
      wrap.appendChild(rightBtn);

      const sync = () => {
        const max = rail.scrollWidth - rail.clientWidth;
        leftBtn.classList.toggle("hidden", max <= 4 || rail.scrollLeft <= 4);
        rightBtn.classList.toggle("hidden", max <= 4 || rail.scrollLeft >= max - 4);
      };
      rail.addEventListener("scroll", sync, { passive: true });
      rail.addEventListener("wheel", (e) => {
        if (e.shiftKey && Math.abs(e.deltaY) > 0 && rail.scrollWidth > rail.clientWidth + 4) {
          e.preventDefault();
          rail.scrollLeft += e.deltaY * 1.4;
        }
      }, { passive: false });
      window.addEventListener("resize", sync, { passive: true });
      requestAnimationFrame(sync);
      setTimeout(sync, 250);
    });
  }
  const stageBodyEl = document.querySelector(".stage-body");
  if (stageBodyEl && typeof MutationObserver !== "undefined") {
    new MutationObserver(() => enhanceHorizontalRails(stageBodyEl))
      .observe(stageBodyEl, { childList: true, subtree: true });
  }

  renderRail();
  switchTab("home");
})();
