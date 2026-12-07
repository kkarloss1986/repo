/* KEK Cinema Web TV — Smart TV D-pad + Mobile + Desktop client (100% NAS-FREE!) */
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const state = {
    tab: "livetv",
    kids: localStorage.getItem("kek_web_kids") === "1",
    wsUser: localStorage.getItem("kek_web_ws_user") || "",
    wsToken: localStorage.getItem("kek_web_ws_token") || "",
    tvCat: "cz",
    tvChannels: [],
    tvCategories: [],
    epgChannelId: "ct_1",
    epgData: null,
    movieType: "movie",
    movieGenre: "",
    hls: null,
    activeVideoIdx: -1,
    reader: {
      title: "",
      author: "",
      bookInfo: [],
      pages: [],
      pageIdx: 0,
      themeIdx: 0,
      fontSize: 20,
      translated: false,
      translatedPages: {},
      speaking: false,
    },
  };

  const THEMES = [
    { cls: "theme-parchment", label: "📜 Pergamen" },
    { cls: "theme-night", label: "🌙 Noční" },
    { cls: "theme-light", label: "☀️ Světlý" },
  ];

  function showToast(msg, ms = 3200) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.remove("hidden");
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.add("hidden"), ms);
  }

  function esc(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  async function apiGet(path) {
    const r = await fetch(path);
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || `HTTP ${r.status}`);
    return data;
  }

  async function apiPost(path, body) {
    const r = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || `HTTP ${r.status}`);
    return data;
  }

  // -------------------------------------------------------------------------
  // Smart TV D-Pad Spatial Navigation (Samsung Tizen, LG webOS, VIDAA, Keyboard)
  // -------------------------------------------------------------------------
  function getFocusable(root) {
    return Array.from(
      root.querySelectorAll('button:not([disabled]):not(.hidden), a[href], input:not([disabled]), select:not([disabled]), [tabindex="0"]')
    ).filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 2 && r.height > 2 && getComputedStyle(el).visibility !== "hidden";
    });
  }

  function activeContainer() {
    if (!$("videoOverlay").classList.contains("hidden")) return $("videoOverlay");
    if (!$("readerOverlay").classList.contains("hidden")) return $("readerOverlay");
    return document.body;
  }

  function moveFocusInDirection(dir) {
    const root = activeContainer();
    const items = getFocusable(root);
    if (!items.length) return;
    const cur = document.activeElement;
    if (!cur || !items.includes(cur)) {
      items[0].focus();
      return;
    }

    const cr = cur.getBoundingClientRect();
    const cx = cr.left + cr.width / 2;
    const cy = cr.top + cr.height / 2;

    let best = null;
    let bestScore = Infinity;
    for (const el of items) {
      if (el === cur) continue;
      const r = el.getBoundingClientRect();
      const ex = r.left + r.width / 2;
      const ey = r.top + r.height / 2;
      const dx = ex - cx;
      const dy = ey - cy;

      if (dir === "left" && dx >= -6) continue;
      if (dir === "right" && dx <= 6) continue;
      if (dir === "up" && dy >= -6) continue;
      if (dir === "down" && dy <= 6) continue;

      const primary = dir === "left" || dir === "right" ? Math.abs(dx) : Math.abs(dy);
      const secondary = dir === "left" || dir === "right" ? Math.abs(dy) : Math.abs(dx);
      const score = primary + secondary * 2.4;
      if (score < bestScore) {
        bestScore = score;
        best = el;
      }
    }

    if (best) {
      best.focus({ preventScroll: false });
      best.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
    }
  }

  document.addEventListener("keydown", (e) => {
    const key = e.key;
    const code = e.keyCode || e.which;
    const isInput = document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);

    // Back key: Escape, Samsung Tizen 10009, LG webOS 461, or Backspace outside input
    if (key === "Escape" || code === 10009 || code === 461 || (key === "Backspace" && !isInput)) {
      if (!$("videoOverlay").classList.contains("hidden")) {
        e.preventDefault();
        closeVideo();
        return;
      }
      if (!$("readerOverlay").classList.contains("hidden")) {
        e.preventDefault();
        closeReader();
        return;
      }
      return;
    }

    // Reader quick page turn when paper is focused
    if (!$("readerOverlay").classList.contains("hidden") && !isInput) {
      if (key === "ArrowRight" && document.activeElement === $("readerPaper")) {
        e.preventDefault();
        turnReaderPage(1);
        return;
      }
      if (key === "ArrowLeft" && document.activeElement === $("readerPaper")) {
        e.preventDefault();
        turnReaderPage(-1);
        return;
      }
    }

    if (isInput && (key === "ArrowLeft" || key === "ArrowRight")) return;

    if (key === "ArrowLeft") { e.preventDefault(); moveFocusInDirection("left"); }
    else if (key === "ArrowRight") { e.preventDefault(); moveFocusInDirection("right"); }
    else if (key === "ArrowUp") { e.preventDefault(); moveFocusInDirection("up"); }
    else if (key === "ArrowDown") { e.preventDefault(); moveFocusInDirection("down"); }
  });

  // -------------------------------------------------------------------------
  // Video Player (HLS.js + Native HLS + Proxy fallback)
  // -------------------------------------------------------------------------
  function destroyHls() {
    if (state.hls) {
      try { state.hls.destroy(); } catch {}
      state.hls = null;
    }
  }

  function closeVideo() {
    destroyHls();
    const v = $("videoEl");
    v.pause();
    v.removeAttribute("src");
    v.load();
    $("videoOverlay").classList.add("hidden");
  }

  function openVideoStream({ title, subtitle = "", url, fallbackUrl = "", channelIdx = -1 }) {
    closeAudio();
    destroyHls();
    state.activeVideoIdx = channelIdx;
    $("videoTitle").textContent = title;
    $("videoSub").textContent = subtitle;
    $("videoPrevChBtn").classList.toggle("hidden", channelIdx < 0);
    $("videoNextChBtn").classList.toggle("hidden", channelIdx < 0);
    $("videoStatus").textContent = "Načítám stream…";
    $("videoStatus").classList.remove("hidden");
    $("videoOverlay").classList.remove("hidden");
    $("videoCloseBtn").focus();

    const v = $("videoEl");
    let triedFallback = false;

    const attach = (src) => {
      destroyHls();
      const isHls = src.includes(".m3u8") || src.includes("/api/hls-proxy");
      if (isHls && window.Hls && window.Hls.isSupported()) {
        const hls = new window.Hls({ enableWorker: true, lowLatencyMode: false });
        state.hls = hls;
        hls.loadSource(src);
        hls.attachMedia(v);
        hls.on(window.Hls.Events.MANIFEST_PARSED, () => {
          $("videoStatus").classList.add("hidden");
          v.play().catch(() => {});
        });
        hls.on(window.Hls.Events.ERROR, (_ev, data) => {
          if (data.fatal) {
            if (!triedFallback && fallbackUrl && src !== fallbackUrl) {
              triedFallback = true;
              $("videoStatus").textContent = "Přepínám na kompatibilní TV proxy stream…";
              attach(fallbackUrl);
            } else {
              $("videoStatus").textContent = "Stream se nepodařilo spustit (může být blokován pro tento prohlížeč nebo geo-omezen).";
            }
          }
        });
      } else {
        v.src = src;
        v.onloadeddata = () => $("videoStatus").classList.add("hidden");
        v.onerror = () => {
          if (!triedFallback && fallbackUrl && src !== fallbackUrl) {
            triedFallback = true;
            attach(fallbackUrl);
          } else {
            $("videoStatus").textContent = "Tento formát videa prohlížeč TV nepodporuje — zkuste MP4 verzi nebo Android TV aplikaci.";
          }
        };
        v.play().catch(() => {});
      }
    };

    attach(url);
  }

  async function playLiveChannelByIndex(idx) {
    const ch = state.tvChannels[idx];
    if (!ch) return;
    showToast(`📺 Ladím ${ch.name}…`, 2000);
    try {
      const res = await apiGet(`/api/livetv/resolve?id=${encodeURIComponent(ch.id)}`);
      // Use proxy_url first for ČT/CORS-strict streams, fallback to direct_url
      const primary = ch.source === "ct" ? res.proxy_url : res.direct_url;
      const secondary = ch.source === "ct" ? res.direct_url : res.proxy_url;
      openVideoStream({
        title: `📺 ${res.name} (${res.quality})`,
        subtitle: res.description,
        url: primary,
        fallbackUrl: secondary,
        channelIdx: idx,
      });
    } catch (e) {
      showToast(e.message, 4500);
    }
  }

  // -------------------------------------------------------------------------
  // Audio Dock (Radios & Audiobooks)
  // -------------------------------------------------------------------------
  function playAudio(title, sub, url) {
    const dock = $("audioDock");
    const el = $("audioEl");
    $("audioTitle").textContent = title;
    $("audioSub").textContent = sub;
    dock.classList.remove("hidden");
    el.src = url;
    el.play().catch(() => {});
  }

  function closeAudio() {
    const el = $("audioEl");
    el.pause();
    el.removeAttribute("src");
    $("audioDock").classList.add("hidden");
  }

  // -------------------------------------------------------------------------
  // Tab 1: Live TV
  // -------------------------------------------------------------------------
  async function renderLiveTv(cat = state.tvCat) {
    state.tvCat = cat;
    $("stageTitle").textContent = "📺 Živá TV zdarma";
    $("stageActions").innerHTML = "";
    $("stageBody").innerHTML = `<div class="loading">Načítám TV stanice…</div>`;
    try {
      const data = await apiGet(`/api/livetv/channels?category=${encodeURIComponent(cat)}&kids=${state.kids}`);
      state.tvChannels = data.channels || [];
      state.tvCategories = data.categories || [];
      $("stageBadge").textContent = `${state.tvChannels.length} stanic`;

      const chips = state.tvCategories
        .map((c) => `<button class="chip ${c.id === cat ? "active" : ""}" data-cat="${esc(c.id)}" tabindex="0">${esc(c.label)}</button>`)
        .join("");

      const cards = state.tvChannels
        .map(
          (ch, idx) => `
          <button class="card ch-card" data-ch-idx="${idx}" tabindex="0">
            <div class="ch-logo">${ch.logo ? `<img src="${esc(ch.logo)}" alt="" loading="lazy" onerror="this.remove()" />` : "📺"}</div>
            <div class="ch-meta">
              <div class="ch-top">
                <strong>${esc(ch.name)}</strong>
                <span class="q-tag">${esc(ch.quality || "HD")}</span>
              </div>
              <small>${esc(ch.description || "Živé internetové vysílání")}</small>
            </div>
          </button>`
        )
        .join("");

      $("stageBody").innerHTML = `
        <div class="chip-bar" id="tvChipBar">${chips}</div>
        <div class="grid-channels">${cards || '<div class="empty">Žádné stanice v této kategorii.</div>'}</div>
      `;

      $("tvChipBar").querySelectorAll(".chip").forEach((b) => {
        b.onclick = () => renderLiveTv(b.dataset.cat);
      });
      $("stageBody").querySelectorAll("[data-ch-idx]").forEach((b) => {
        b.onclick = () => playLiveChannelByIndex(Number(b.dataset.chIdx));
      });
    } catch (e) {
      $("stageBody").innerHTML = `<div class="empty">Chyba načtení: ${esc(e.message)}</div>`;
    }
  }

  // -------------------------------------------------------------------------
  // Tab 2: 2-Pane TV Program (EPG)
  // -------------------------------------------------------------------------
  async function renderEpg(selectedId = state.epgChannelId) {
    state.epgChannelId = selectedId;
    $("stageTitle").textContent = "📅 TV Program (EPG)";
    $("stageBadge").textContent = "Česká televize živý rozpis";
    $("stageActions").innerHTML = "";

    if (!state.tvChannels.length) {
      const data = await apiGet(`/api/livetv/channels?category=cz&kids=${state.kids}`).catch(() => ({ channels: [] }));
      state.tvChannels = data.channels || [];
    }
    const epgChs = state.tvChannels.filter((c) => c.source === "ct");
    const list = epgChs.length ? epgChs : state.tvChannels.slice(0, 10);
    if (!list.some((c) => c.id === selectedId) && list.length) {
      state.epgChannelId = list[0].id;
    }

    $("stageBody").innerHTML = `
      <div class="epg-layout">
        <div class="epg-channels" id="epgChList">
          ${list
            .map(
              (c) => `
              <button class="epg-row ${c.id === state.epgChannelId ? "current" : ""}" data-epg-ch="${esc(c.id)}" tabindex="0">
                <div>
                  <strong>${esc(c.name)}</strong>
                  <div style="font-size:12px;color:#94a3b8;margin-top:2px;">${esc(c.quality || "HD")} • ${esc(c.country || "CZ")}</div>
                </div>
              </button>`
            )
            .join("")}
        </div>
        <div class="epg-schedule" id="epgSchedBox">
          <div class="loading">Načítám denní TV program…</div>
        </div>
      </div>
    `;

    $("epgChList").querySelectorAll("[data-epg-ch]").forEach((btn) => {
      btn.onclick = () => renderEpg(btn.dataset.epgCh);
    });

    try {
      const epg = await apiGet(`/api/livetv/epg?id=${encodeURIComponent(state.epgChannelId)}`);
      const sched = epg.schedule || [];
      const chIdx = state.tvChannels.findIndex((c) => c.id === state.epgChannelId);

      const head = `
        <div class="epg-head-bar">
          <div>
            <strong>📅 ${esc(epg.channel_name)}</strong>
            <div style="font-size:12.5px;color:#93c5fd;">${epg.now ? `Právě běží: ${esc(epg.now.title)} (${esc(epg.now.start)}–${esc(epg.now.end)})` : esc(epg.channel_description)}</div>
          </div>
          ${chIdx >= 0 ? `<button class="btn btn-primary" id="epgWatchBtn" tabindex="0">▶ Sledovat živě</button>` : ""}
        </div>
      `;

      const rows = sched
        .map(
          (item) => `
          <button class="epg-row ${item.isCurrent ? "current" : ""}" data-epg-title="${esc(item.title)}" data-epg-desc="${esc(item.description || item.subtitle || "Bez podrobného popisu.")}" tabindex="0">
            <div class="epg-time">${esc(item.start)}<div style="font-size:10.5px;color:#94a3b8;font-weight:500;">do ${esc(item.end)}</div></div>
            <div style="flex:1;min-width:0;">
              <div>${item.isCurrent ? '<span class="epg-live-pill">PRÁVĚ BĚŽÍ</span>' : ""}<strong>${esc(item.title)}</strong></div>
              ${item.genre || item.subtitle ? `<div style="font-size:12px;color:#93c5fd;margin-top:2px;">${esc([item.genre, item.subtitle].filter(Boolean).join(" • "))}</div>` : ""}
              ${item.description ? `<div style="font-size:12px;color:#cbd5e1;margin-top:3px;">${esc(item.description)}</div>` : ""}
            </div>
          </button>`
        )
        .join("");

      $("epgSchedBox").innerHTML = head + (rows || '<div class="empty">Hodinový program pro tuto stanici není dostupný.</div>');
      if ($("epgWatchBtn")) {
        $("epgWatchBtn").onclick = () => playLiveChannelByIndex(chIdx);
      }
      $("epgSchedBox").querySelectorAll("[data-epg-title]").forEach((r) => {
        r.onclick = () => showToast(`${r.dataset.epgTitle}: ${r.dataset.epgDesc}`, 5500);
      });
      const curRow = $("epgSchedBox").querySelector(".epg-row.current");
      if (curRow) curRow.scrollIntoView({ block: "center" });
    } catch (e) {
      $("epgSchedBox").innerHTML = `<div class="empty">Nepodařilo se načíst EPG: ${esc(e.message)}</div>`;
    }
  }

  // -------------------------------------------------------------------------
  // Tab 3: Movies & Series (Cinemeta + User's Own Webshare MP4-First)
  // -------------------------------------------------------------------------
  async function renderMovies(query = "") {
    $("stageTitle").textContent = "🎬 Filmy & Seriály";
    $("stageBadge").textContent = state.wsToken ? `Webshare: ${state.wsUser}` : "Katalog + Webshare";
    $("stageActions").innerHTML = `
      <button class="btn ${state.movieType === "movie" ? "btn-primary" : "btn-secondary"}" id="mvMovieBtn" tabindex="0">🎬 Filmy</button>
      <button class="btn ${state.movieType === "series" ? "btn-primary" : "btn-secondary"}" id="mvSeriesBtn" tabindex="0">📺 Seriály</button>
    `;
    $("mvMovieBtn").onclick = () => { state.movieType = "movie"; renderMovies(); };
    $("mvSeriesBtn").onclick = () => { state.movieType = "series"; renderMovies(); };

    $("stageBody").innerHTML = `
      <form class="search-row" id="mvSearchForm">
        <input class="input" id="mvSearchInput" type="search" value="${esc(query)}" placeholder="Hledat film/seriál (nebo rovnou na Webshare)…" />
        <button class="btn btn-primary" type="submit" tabindex="0">🔍 Hledat</button>
        <button class="btn btn-secondary" type="button" id="mvWsDirectBtn" tabindex="0">☁️ Hledat na Webshare</button>
      </form>
      <div id="mvResults"><div class="loading">Načítám katalog…</div></div>
    `;

    $("mvSearchForm").onsubmit = (e) => {
      e.preventDefault();
      renderMovies($("mvSearchInput").value.trim());
    };
    $("mvWsDirectBtn").onclick = () => searchWebshareMovies($("mvSearchInput").value.trim());

    try {
      const genre = state.kids ? "Family" : state.movieGenre;
      const data = await apiGet(`/api/discover?type=${state.movieType}&genre=${encodeURIComponent(genre)}&q=${encodeURIComponent(query)}`);
      const items = data.items || [];
      $("mvResults").innerHTML = `
        <div class="grid-posters">
          ${items
            .map(
              (it) => `
              <button class="card poster-card" data-mv-title="${esc(it.title)}" data-mv-year="${esc(it.year)}" tabindex="0">
                ${it.poster ? `<img class="poster-img" src="${esc(it.poster)}" alt="${esc(it.title)}" loading="lazy" />` : `<div class="poster-img"></div>`}
                <div class="poster-info">
                  <strong>${esc(it.title)}</strong>
                  <small>${esc([it.year, it.rating ? `⭐ ${it.rating}` : ""].filter(Boolean).join(" • "))}</small>
                </div>
              </button>`
            )
            .join("")}
        </div>
      `;
      $("mvResults").querySelectorAll("[data-mv-title]").forEach((b) => {
        b.onclick = () => searchWebshareMovies(`${b.dataset.mvTitle} ${b.dataset.mvYear}`.trim());
      });
    } catch (e) {
      $("mvResults").innerHTML = `<div class="empty">Chyba katalogu: ${esc(e.message)}</div>`;
    }
  }

  async function searchWebshareMovies(q) {
    if (!q) { showToast("Zadej název filmu nebo seriálu."); return; }
    const box = $("mvResults");
    box.innerHTML = `<div class="loading">Hledám „${esc(q)}“ na Webshare (MP4 pro TV prohlížeč řadím první)…</div>`;
    try {
      const data = await apiPost("/api/webshare/search", { q, token: state.wsToken, category: "video" });
      const items = data.items || [];
      if (!items.length) {
        box.innerHTML = `<div class="empty">Na Webshare nic nenalezeno pro „${esc(q)}“.</div>`;
        return;
      }
      box.innerHTML = `
        <div style="margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <strong>☁️ Výsledky Webshare pro „${esc(q)}“ (${items.length})</strong>
          ${!state.wsToken ? `<span style="color:#fcd34d;font-size:12.5px;">💡 Pro přehrávání se přihlas vlastním Webshare účtem v „⚙️ Účet &amp; Appky“.</span>` : ""}
        </div>
        <div class="list-stack">
          ${items
            .map(
              (f) => `
              <button class="list-item" data-ws-ident="${esc(f.ident)}" data-ws-name="${esc(f.name)}" tabindex="0">
                <div style="min-width:0;flex:1;">
                  <strong style="display:block;word-break:break-word;">${esc(f.name)}</strong>
                  <small style="color:#94a3b8;">${esc(f.sizeLabel)} ${f.isCz ? "• 🇨🇿 CZ/SK" : ""}</small>
                </div>
                <span class="${f.browserPlayable ? "pill-mp4" : "pill-mkv"}">
                  ${f.browserPlayable ? "✅ MP4 (TV prohlížeč)" : "MKV (externí/PC)"}
                </span>
              </button>`
            )
            .join("")}
        </div>
      `;
      box.querySelectorAll("[data-ws-ident]").forEach((btn) => {
        btn.onclick = async () => {
          if (!state.wsToken) {
            showToast("Nejdřív se přihlas svým Webshare účtem v záložce ⚙️ Účet & Appky.", 4500);
            switchTab("settings");
            return;
          }
          showToast("Získávám stream link z Webshare…", 2000);
          try {
            const res = await apiPost("/api/webshare/link", { ident: btn.dataset.wsIdent, token: state.wsToken });
            openVideoStream({
              title: btn.dataset.wsName,
              subtitle: "Webshare přímý HTTPS stream",
              url: res.link,
            });
          } catch (err) {
            showToast(err.message, 4500);
          }
        };
      });
    } catch (e) {
      box.innerHTML = `<div class="empty">Chyba Webshare: ${esc(e.message)}</div>`;
    }
  }

  // -------------------------------------------------------------------------
  // Tab 4: Free E-Books + AI Sazeč + AI Překladač + Speech Reader
  // -------------------------------------------------------------------------
  async function renderBooks(q = "") {
    $("stageTitle").textContent = "📚 Knihy & Čtečka (AI Sazeč)";
    $("stageBadge").textContent = "MLP Praha + Gutenberg zdarma";
    $("stageActions").innerHTML = "";
    $("stageBody").innerHTML = `
      <form class="search-row" id="bkSearchForm">
        <input class="input" id="bkSearchInput" type="search" value="${esc(q)}" placeholder="Hledat knihu nebo autora (Čapek, Němcová, Verne, Doyle)…" />
        <button class="btn btn-primary" type="submit" tabindex="0">🔍 Hledat</button>
      </form>
      <div id="bkResults"><div class="loading">Načítám knihovnu…</div></div>
    `;
    $("bkSearchForm").onsubmit = (e) => {
      e.preventDefault();
      renderBooks($("bkSearchInput").value.trim());
    };

    try {
      const data = await apiGet(`/api/books/search?q=${encodeURIComponent(q)}&kids=${state.kids}`);
      const items = data.items || [];
      $("bkResults").innerHTML = `
        <div class="grid-books">
          ${items
            .map(
              (b) => `
              <button class="card" data-bk-url="${esc(b.read_url)}" data-bk-title="${esc(b.title)}" data-bk-author="${esc(b.author)}" tabindex="0">
                <strong>📖 ${esc(b.title)}</strong>
                <small style="color:#93c5fd;">✍️ ${esc(b.author)}</small>
                <small style="color:#94a3b8;">${esc(b.source)} • ${esc((b.lang || "cs").toUpperCase())}</small>
              </button>`
            )
            .join("")}
        </div>
      `;
      $("bkResults").querySelectorAll("[data-bk-url]").forEach((btn) => {
        btn.onclick = () => openBookReader(btn.dataset.bkTitle, btn.dataset.bkAuthor, btn.dataset.bkUrl);
      });
    } catch (e) {
      $("bkResults").innerHTML = `<div class="empty">Chyba knihovny: ${esc(e.message)}</div>`;
    }
  }

  function paginateParagraphs(paras, charsPerPage = 1600) {
    const pages = [];
    let cur = [];
    let len = 0;
    for (const p of paras) {
      if (cur.length && len + p.length > charsPerPage) {
        pages.push(cur);
        cur = [];
        len = 0;
      }
      cur.push(p);
      len += p.length;
    }
    if (cur.length) pages.push(cur);
    return pages.length ? pages : [["Kniha neobsahuje čitelný text."]];
  }

  function sanitizeForSpeech(raw) {
    return String(raw || "")
      .replace(/https?:\/\/\S+|www\.\S+/gi, " ")
      .replace(/\ba\s*\/\s*nebo\b/gi, "a nebo")
      .replace(/(\d+)\s*\/\s*(\d+)/g, "$1, $2")
      .replace(/([A-Za-zÁČĎÉĚÍŇÓŘŠŤÚŮÝŽáčďéěíňóřšťúůýž]+)\s*\/\s*([A-Za-zÁČĎÉĚÍŇÓŘŠŤÚŮÝŽáčďéěíňóřšťúůýž]+)/g, "$1, nebo $2")
      .replace(/[/\\*_|~^#<>[\]{}]+/g, " ")
      .replace(/\s+[–—-]\s+/g, ", ")
      .replace(/\s+/g, " ")
      .trim();
  }

  async function openBookReader(title, author, readUrl) {
    showToast("✨ AI Sazeč připravuje knihu…", 2500);
    try {
      const data = await apiGet(`/api/books/read?url=${encodeURIComponent(readUrl)}`);
      state.reader.title = title;
      state.reader.author = author;
      state.reader.bookInfo = data.book_info || [];
      state.reader.pages = paginateParagraphs(data.paragraphs || []);
      state.reader.pageIdx = 0;
      state.reader.translated = false;
      state.reader.translatedPages = {};
      $("readerTitle").textContent = `${title}${author ? ` — ${author}` : ""}`;
      $("readerOverlay").classList.remove("hidden");
      renderReaderPage();
      $("readerPaper").focus();
    } catch (e) {
      showToast(e.message, 4500);
    }
  }

  function renderReaderPage() {
    const r = state.reader;
    const paras = (r.translated && r.translatedPages[r.pageIdx]) || r.pages[r.pageIdx] || [];
    $("readerPageInfo").textContent = `Strana ${r.pageIdx + 1} / ${r.pages.length}${r.translated ? " • Přeloženo do CZ" : ""}`;
    $("readerContent").style.fontSize = `${r.fontSize}px`;
    $("readerContent").innerHTML = paras.map((p) => `<p>${esc(p)}</p>`).join("");
    $("readerPaper").scrollTop = 0;
  }

  function stopSpeaking() {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    state.reader.speaking = false;
    $("readerSpeakBtn").textContent = "🎙️ Číst nahlas";
  }

  function turnReaderPage(delta) {
    stopSpeaking();
    const r = state.reader;
    const next = Math.max(0, Math.min(r.pages.length - 1, r.pageIdx + delta));
    if (next !== r.pageIdx) {
      r.pageIdx = next;
      renderReaderPage();
      if (r.translated && !r.translatedPages[next]) translateCurrentPage();
    }
  }

  async function translateCurrentPage() {
    const r = state.reader;
    const orig = r.pages[r.pageIdx] || [];
    showToast("🌐 Překládám stránku do češtiny…", 2000);
    try {
      const res = await apiPost("/api/books/translate", { texts: orig });
      r.translatedPages[r.pageIdx] = res.translations || orig;
      r.translated = true;
      renderReaderPage();
    } catch (e) {
      showToast(e.message, 4000);
    }
  }

  function toggleReaderSpeak() {
    if (!("speechSynthesis" in window)) {
      showToast("Tento TV prohlížeč nepodporuje hlasové předčítání.");
      return;
    }
    if (state.reader.speaking) {
      stopSpeaking();
      return;
    }
    const r = state.reader;
    const paras = (r.translated && r.translatedPages[r.pageIdx]) || r.pages[r.pageIdx] || [];
    const text = sanitizeForSpeech(paras.join(" "));
    if (!text) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "cs-CZ";
    u.rate = 0.92;
    u.onend = () => {
      state.reader.speaking = false;
      $("readerSpeakBtn").textContent = "🎙️ Číst nahlas";
    };
    state.reader.speaking = true;
    $("readerSpeakBtn").textContent = "⏹ Stop čtení";
    window.speechSynthesis.speak(u);
  }

  function closeReader() {
    stopSpeaking();
    $("readerOverlay").classList.add("hidden");
  }

  // -------------------------------------------------------------------------
  // Tab 5: Audiobooks (Český rozhlas mujRozhlas)
  // -------------------------------------------------------------------------
  async function renderAudiobooks() {
    $("stageTitle").textContent = "🎧 Audioknihy & Pohádky";
    $("stageBadge").textContent = "Český rozhlas (mujRozhlas)";
    $("stageActions").innerHTML = "";
    $("stageBody").innerHTML = `<div class="loading">Načítám pořady Českého rozhlasu…</div>`;
    try {
      const data = await apiGet(`/api/audiobooks/home?kids=${state.kids}`);
      const sections = data.sections || [];
      $("stageBody").innerHTML = sections
        .map(
          (sec) => `
          <h2 style="margin:14px 0 10px;font-size:16px;">${esc(sec.title)}</h2>
          <div class="grid-books">
            ${(sec.shows || [])
              .map(
                (sh) => `
                <button class="card" data-show-id="${esc(sh.id)}" data-show-title="${esc(sh.title)}" tabindex="0">
                  <strong>🎧 ${esc(sh.title)}</strong>
                  <small style="color:#94a3b8;">${esc(sh.subtitle || "Český rozhlas")}</small>
                </button>`
              )
              .join("")}
          </div>`
        )
        .join("");

      $("stageBody").querySelectorAll("[data-show-id]").forEach((b) => {
        b.onclick = () => openAudiobookShow(b.dataset.showId, b.dataset.showTitle);
      });
    } catch (e) {
      $("stageBody").innerHTML = `<div class="empty">Chyba načtení: ${esc(e.message)}</div>`;
    }
  }

  async function openAudiobookShow(id, title) {
    $("stageTitle").textContent = `🎧 ${title}`;
    $("stageActions").innerHTML = `<button class="btn btn-secondary" id="abBackBtn" tabindex="0">◀ Zpět na pořady</button>`;
    $("abBackBtn").onclick = () => renderAudiobooks();
    $("stageBody").innerHTML = `<div class="loading">Načítám epizody…</div>`;
    try {
      const data = await apiGet(`/api/audiobooks/show?id=${encodeURIComponent(id)}`);
      const eps = data.episodes || [];
      $("stageBody").innerHTML = `
        <div class="list-stack">
          ${eps
            .map(
              (ep) => `
              <button class="list-item" data-audio-url="${esc(ep.audio_url)}" data-audio-title="${esc(ep.title)}" tabindex="0">
                <div style="min-width:0;flex:1;">
                  <strong>▶ ${esc(ep.title)}</strong>
                  ${ep.description ? `<small style="display:block;color:#94a3b8;margin-top:3px;">${esc(ep.description.slice(0, 180))}</small>` : ""}
                </div>
                <span class="q-tag">${ep.duration ? `${Math.round(ep.duration / 60)} min` : "MP3"}</span>
              </button>`
            )
            .join("") || '<div class="empty">Žádné dostupné epizody.</div>'}
        </div>
      `;
      $("stageBody").querySelectorAll("[data-audio-url]").forEach((b) => {
        b.onclick = () => playAudio(b.dataset.audioTitle, title, b.dataset.audioUrl);
      });
    } catch (e) {
      $("stageBody").innerHTML = `<div class="empty">Chyba: ${esc(e.message)}</div>`;
    }
  }

  // -------------------------------------------------------------------------
  // Tab 6: Radios
  // -------------------------------------------------------------------------
  async function renderRadios(q = "") {
    $("stageTitle").textContent = "🎵 Česká & Slovenská rádia";
    $("stageActions").innerHTML = "";
    $("stageBody").innerHTML = `
      <form class="search-row" id="radSearchForm">
        <input class="input" id="radSearchInput" type="search" value="${esc(q)}" placeholder="Hledat rádio (Evropa 2, Impuls, Rock, Jazz, Pohádky)…" />
        <button class="btn btn-primary" type="submit" tabindex="0">🔍 Hledat</button>
      </form>
      <div id="radResults"><div class="loading">Načítám rádia…</div></div>
    `;
    $("radSearchForm").onsubmit = (e) => {
      e.preventDefault();
      renderRadios($("radSearchInput").value.trim());
    };
    try {
      const data = await apiGet(`/api/radios?q=${encodeURIComponent(q)}&kids=${state.kids}`);
      const items = data.items || [];
      $("stageBadge").textContent = `${items.length} stanic`;
      $("radResults").innerHTML = `
        <div class="grid-channels">
          ${items
            .map(
              (r) => `
              <button class="card" data-rad-url="${esc(r.stream_url)}" data-rad-name="${esc(r.name)}" data-rad-genre="${esc(r.genre || "")}" tabindex="0">
                <div class="ch-top">
                  <strong>📻 ${esc(r.name)}</strong>
                  <span class="q-tag">${r.bitrate || 128}k</span>
                </div>
                <small style="color:#94a3b8;">${esc(r.genre || "Online rádio")}</small>
              </button>`
            )
            .join("")}
        </div>
      `;
      $("radResults").querySelectorAll("[data-rad-url]").forEach((b) => {
        b.onclick = () => playAudio(`📻 ${b.dataset.radName}`, b.dataset.radGenre, b.dataset.radUrl);
      });
    } catch (e) {
      $("radResults").innerHTML = `<div class="empty">Chyba: ${esc(e.message)}</div>`;
    }
  }

  // -------------------------------------------------------------------------
  // Tab 7: User's Own Webshare Account + Native App Downloads
  // -------------------------------------------------------------------------
  // Minimal MD5 + Unix md5crypt ($1$) + SHA-1 for client-side Webshare login (password NEVER sent in plaintext!)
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
    const n = bytes.length;
    const state4 = [1732584193, -271733879, -1732584194, 271733878];
    const blk = new Int32Array(16);
    let i = 0;
    for (; i + 64 <= n; i += 64) {
      for (let j = 0; j < 16; j++) {
        const o = i + j * 4;
        blk[j] = bytes[o] | (bytes[o + 1] << 8) | (bytes[o + 2] << 16) | (bytes[o + 3] << 24);
      }
      md5cycle(state4, blk);
    }
    const tail = new Uint8Array(128);
    const rem = n - i;
    tail.set(bytes.subarray(i), 0);
    tail[rem] = 0x80;
    const totalLen = rem < 56 ? 64 : 128;
    const bitLen = n * 8;
    tail[totalLen - 8] = bitLen & 0xff;
    tail[totalLen - 7] = (bitLen >>> 8) & 0xff;
    tail[totalLen - 6] = (bitLen >>> 16) & 0xff;
    tail[totalLen - 5] = (bitLen >>> 24) & 0xff;
    for (let off = 0; off < totalLen; off += 64) {
      for (let j = 0; j < 16; j++) {
        const o = off + j * 4;
        blk[j] = tail[o] | (tail[o + 1] << 8) | (tail[o + 2] << 16) | (tail[o + 3] << 24);
      }
      md5cycle(state4, blk);
    }
    const out = new Uint8Array(16);
    for (let j = 0; j < 4; j++) {
      out[j * 4] = state4[j] & 0xff;
      out[j * 4 + 1] = (state4[j] >>> 8) & 0xff;
      out[j * 4 + 2] = (state4[j] >>> 16) & 0xff;
      out[j * 4 + 3] = (state4[j] >>> 24) & 0xff;
    }
    return out;
  }

  function concatU8(...arrs) {
    const len = arrs.reduce((s, a) => s + a.length, 0);
    const out = new Uint8Array(len);
    let off = 0;
    for (const a of arrs) { out.set(a, off); off += a.length; }
    return out;
  }

  function md5Crypt(password, salt) {
    const enc = new TextEncoder();
    const pw = enc.encode(password);
    const s = enc.encode(salt.slice(0, 8));
    const magic = enc.encode("$1$");
    let alt = md5Bytes(concatU8(pw, s, pw));
    const initParts = [pw, magic, s];
    for (let pl = pw.length; pl > 0; pl -= 16) initParts.push(alt.subarray(0, Math.min(16, pl)));
    for (let i = pw.length; i > 0; i >>= 1) initParts.push(i & 1 ? new Uint8Array([0]) : pw.subarray(0, 1));
    let final = md5Bytes(concatU8(...initParts));
    for (let i = 0; i < 1000; i++) {
      const p = [];
      p.push(i & 1 ? pw : final);
      if (i % 3) p.push(s);
      if (i % 7) p.push(pw);
      p.push(i & 1 ? final : pw);
      final = md5Bytes(concatU8(...p));
    }
    const itoa = "./0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
    const to64 = (v, n) => { let r = ""; while (--n >= 0) { r += itoa[v & 0x3f]; v >>>= 6; } return r; };
    let res = `$1$${salt.slice(0, 8)}$`;
    res += to64((final[0] << 16) | (final[6] << 8) | final[12], 4);
    res += to64((final[1] << 16) | (final[7] << 8) | final[13], 4);
    res += to64((final[2] << 16) | (final[8] << 8) | final[14], 4);
    res += to64((final[3] << 16) | (final[9] << 8) | final[15], 4);
    res += to64((final[4] << 16) | (final[10] << 8) | final[5], 4);
    res += to64(final[11], 2);
    return res;
  }

  async function sha1Hex(str) {
    const buf = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(str));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  function renderSettings() {
    $("stageTitle").textContent = "⚙️ Účet Webshare & Nativní aplikace";
    $("stageBadge").textContent = "100% bez NASu";
    $("stageActions").innerHTML = "";
    $("stageBody").innerHTML = `
      <div class="settings-grid">
        <div class="box">
          <h2>☁️ Vlastní Webshare účet</h2>
          <p>Přihlašovací token se ukládá <strong>pouze v tomto prohlížeči</strong>. Webová verze nepoužívá žádný cizí NAS ani serverové úložiště.</p>
          ${
            state.wsToken
              ? `<p style="color:#86efac;font-weight:700;">✅ Přihlášen jako: ${esc(state.wsUser)}</p>
                 <button class="btn btn-secondary" id="wsLogoutBtn" tabindex="0">Odhlásit Webshare</button>`
              : `<form id="wsLoginForm">
                  <div class="field"><label>Uživatelské jméno nebo e-mail</label><input class="input" id="wsUserIn" required value="${esc(state.wsUser)}" /></div>
                  <div class="field"><label>Heslo</label><input class="input" id="wsPassIn" type="password" required /></div>
                  <button class="btn btn-primary" type="submit" tabindex="0">Přihlásit Webshare</button>
                 </form>`
          }
        </div>
        <div class="box">
          <h2>📦 Nativní aplikace KEK Cinema (4K HDR, MKV, AI Režisér)</h2>
          <p>Pro Android TV, mobily a Windows doporučujeme nativní aplikaci s plnou podporou 4K MKV, Dolby Atmos a všech 3 vrstev českých AI hlasů:</p>
          <div class="list-stack">
            <a class="list-item" href="https://github.com/kkarloss1986/repo/releases/latest" target="_blank" rel="noopener">
              <div><strong>📺 Android TV / Mobil / Windows (GitHub Releases)</strong><small style="display:block;color:#94a3b8;">Automatické aktualizace + Standalone režim</small></div>
              <span class="q-tag">Stáhnout ↗</span>
            </a>
            <a class="list-item" href="https://github.com/kkarloss1986/repo" target="_blank" rel="noopener">
              <div><strong>📖 Kompletní přehled verzí podle OS</strong><small style="display:block;color:#94a3b8;">github.com/kkarloss1986/repo</small></div>
              <span class="q-tag">Otevřít ↗</span>
            </a>
          </div>
        </div>
      </div>
    `;

    if ($("wsLogoutBtn")) {
      $("wsLogoutBtn").onclick = () => {
        state.wsToken = "";
        localStorage.removeItem("kek_web_ws_token");
        showToast("Webshare odhlášen.");
        renderSettings();
      };
    }
    if ($("wsLoginForm")) {
      $("wsLoginForm").onsubmit = async (e) => {
        e.preventDefault();
        const user = $("wsUserIn").value.trim();
        const pass = $("wsPassIn").value;
        showToast("Přihlašuji k Webshare…", 2000);
        try {
          const saltRes = await apiPost("/api/webshare/salt", { username: user });
          if (saltRes.status !== "OK" || !saltRes.salt) throw new Error(saltRes.message || "Uživatel nenalezen.");
          const hash = await sha1Hex(md5Crypt(pass, saltRes.salt));
          const loginRes = await apiPost("/api/webshare/login", { username: user, password_hash: hash });
          if (loginRes.status !== "OK" || !loginRes.token) throw new Error(loginRes.message || "Špatné heslo.");
          state.wsUser = user;
          state.wsToken = loginRes.token;
          localStorage.setItem("kek_web_ws_user", user);
          localStorage.setItem("kek_web_ws_token", loginRes.token);
          showToast("✅ Webshare přihlášen!");
          renderSettings();
        } catch (err) {
          showToast(`Chyba přihlášení: ${err.message}`, 4500);
        }
      };
    }
  }

  // -------------------------------------------------------------------------
  // Navigation & Bindings
  // -------------------------------------------------------------------------
  function switchTab(tab) {
    state.tab = tab;
    document.querySelectorAll(".rail-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
    if (tab === "livetv") renderLiveTv();
    else if (tab === "epg") renderEpg();
    else if (tab === "movies") renderMovies();
    else if (tab === "books") renderBooks();
    else if (tab === "audiobooks") renderAudiobooks();
    else if (tab === "radios") renderRadios();
    else if (tab === "settings") renderSettings();
  }

  function syncKidsBtn() {
    const b = $("kidsToggleBtn");
    b.textContent = state.kids ? "👶 Dětský režim: ZAP" : "👶 Dětský režim: VYP";
    b.classList.toggle("on", state.kids);
  }

  document.querySelectorAll(".rail-btn").forEach((b) => {
    b.onclick = () => switchTab(b.dataset.tab);
  });

  $("kidsToggleBtn").onclick = () => {
    state.kids = !state.kids;
    localStorage.setItem("kek_web_kids", state.kids ? "1" : "0");
    syncKidsBtn();
    switchTab(state.tab);
  };

  $("audioCloseBtn").onclick = closeAudio;
  $("videoCloseBtn").onclick = closeVideo;
  $("videoFsBtn").onclick = () => {
    const v = $("videoEl");
    if (v.requestFullscreen) v.requestFullscreen().catch(() => {});
  };
  $("videoPrevChBtn").onclick = () => {
    if (!state.tvChannels.length) return;
    const prev = (state.activeVideoIdx - 1 + state.tvChannels.length) % state.tvChannels.length;
    playLiveChannelByIndex(prev);
  };
  $("videoNextChBtn").onclick = () => {
    if (!state.tvChannels.length) return;
    const next = (state.activeVideoIdx + 1) % state.tvChannels.length;
    playLiveChannelByIndex(next);
  };

  $("readerCloseBtn").onclick = closeReader;
  $("readerPrevBtn").onclick = () => turnReaderPage(-1);
  $("readerNextBtn").onclick = () => turnReaderPage(1);
  $("readerThemeBtn").onclick = () => {
    const r = state.reader;
    r.themeIdx = (r.themeIdx + 1) % THEMES.length;
    const t = THEMES[r.themeIdx];
    $("readerPaper").className = `reader-paper ${t.cls}`;
    $("readerThemeBtn").textContent = t.label;
  };
  $("readerFontMinusBtn").onclick = () => { state.reader.fontSize = Math.max(14, state.reader.fontSize - 2); renderReaderPage(); };
  $("readerFontPlusBtn").onclick = () => { state.reader.fontSize = Math.min(34, state.reader.fontSize + 2); renderReaderPage(); };
  $("readerTranslateBtn").onclick = () => {
    if (state.reader.translated) {
      state.reader.translated = false;
      renderReaderPage();
    } else {
      translateCurrentPage();
    }
  };
  $("readerSpeakBtn").onclick = toggleReaderSpeak;
  $("readerInfoBtn").onclick = () => {
    const info = state.reader.bookInfo;
    showToast(info.length ? `Tiráž (${info.length} řádků): ${info.slice(0, 3).join(" · ")}` : "Kniha neobsahovala samostatnou tiráž.", 6000);
  };

  syncKidsBtn();
  switchTab("livetv");
})();
