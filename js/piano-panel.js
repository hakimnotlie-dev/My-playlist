/*
 * My Playlist — Piano Book (single component)
 *
 * One book that starts CLOSED (small leather cover) and physically OPENS in its
 * original position when clicked: the front cover rotates 3D around its spine,
 * revealing the two inner pages. No separate popup, no fullscreen overlay.
 * Closing reverses the animation and returns to the exact closed state.
 *
 * Shown while "From The Start" is playing. Hidden otherwise.
 */

(function () {
  "use strict";

  class PianoBook {
    constructor(options = {}) {
      this.coverPlayer = options.coverPlayer || null;
      this.master = options.master || document.getElementById("audio");
      this.covers = (options.covers || window.pianoCovers || []).map(c => Object.assign({}, c, {
        pinned: c.pinned || false,
        pinHeight: c.pinHeight || 0
      }));
      this.selectedCoverId = options.selectedCoverId || null;

      this.element = null;
      this.pagesEl = null;
      this.frontCoverEl = null;
      this.songListEl = null;
      this.nowPlayingEl = null;
      this.emptyEl = null;
      this.closeBtn = null;

      this.isOpen = false;
      this.isClosing = false;
      this.currentMode = "both";
      this.visualizerEnabled = true;
      this.pianoAutoPlay = false;
      this.pianoMasterSrc = null;

      // Pinch-to-scale (two fingers) so the book can be shrunk/grown without
      // the resize handle. Multiplies the open/closed base scale.
      this.pinchScale = 1;
      this.minScale = 0.3;
      this.maxScale = 1.5;
this.isPinching = false;
      this.userPlaced = false;

      this.isDragging = false;
      this.hasMoved = false;
      this.startX = 0;
      this.startY = 0;
      this.dragLeft = 0;
      this.dragTop = 0;
      this.dragW = 0;
      this.dragH = 0;
      this.isResizing = false;
      this.resizeStartX = 0;
      this.resizeStartY = 0;
      this.resizeStartW = 0;
      this.resizeStartH = 0;

      this.createUI();
    }

    createUI() {
      this.element = document.createElement("div");
      this.element.className = "piano-book";
      this.element.innerHTML = `
        <div class="piano-book__perspective">
          <div class="piano-book__pages">
            <div class="piano-book__page piano-book__page--left">
              <div class="piano-book__page-header">
                <h2 class="piano-book__page-title">Piano Covers</h2>
                <p class="piano-book__page-subtitle">Pinned songs play first · ${this.covers.length} covers</p>
              </div>
              <div class="piano-book__song-list"></div>
              <div class="piano-book__settings-footer">
                <div class="piano-book__settings-group">
                  <label class="piano-book__settings-label">Playback mode</label>
                  <div class="piano-book__modes" aria-label="Playback mode">
                    <button class="piano-book__mode piano-book__mode--both" type="button" data-mode="both" aria-pressed="true">Both</button>
                    <button class="piano-book__mode piano-book__mode--original" type="button" data-mode="original" aria-pressed="false">Original</button>
                    <button class="piano-book__mode piano-book__mode--cover" type="button" data-mode="cover" aria-pressed="false">Piano</button>
                  </div>
                </div>
                <div class="piano-book__settings-group">
                  <label class="piano-book__settings-label">Piano cover</label>
                  <select class="piano-book__cover-select" aria-label="Choose piano cover"></select>
                </div>
              </div>
            </div>
            <div class="piano-book__spine"></div>
            <div class="piano-book__page piano-book__page--right">
              <div class="piano-book__right-content">
                <div class="piano-book__right-header">
                  <div>
                    <h2 class="piano-book__right-title">Now Playing</h2>
                    <p class="piano-book__right-subtitle">Piano cover player</p>
                  </div>
                  <button class="piano-book__pin-toggle" type="button" aria-label="Pin song" aria-pressed="false">📌</button>
                </div>
                <div class="piano-book__right-body">
                  <div class="piano-book__empty">
                    <div class="piano-book__empty-icon">📖</div>
                    <h3 class="piano-book__empty-title">Choose a cover</h3>
                    <p class="piano-book__empty-desc">Select a piano cover from the left page.</p>
                  </div>
                  <div class="piano-book__now-playing" style="display:none">
                    <div class="piano-book__np-cover">
                      <div class="piano-book__np-cover-img"></div>
                      <div class="piano-book__np-cover-glare"></div>
                    </div>
                    <div class="piano-book__np-info">
                      <div class="piano-book__np-title"></div>
                      <div class="piano-book__np-artist"></div>
                      <div class="piano-book__np-controls">
                        <button class="piano-book__np-btn piano-book__np-btn--play" type="button" aria-label="Play/Pause">▶</button>
                        <button class="piano-book__np-btn piano-book__np-btn--pin" type="button" aria-label="Pin song">📌</button>
                      </div>
                    </div>
                    <div class="piano-book__np-progress">
                      <div class="piano-book__np-progress-bar"></div>
                    </div>
                    <div class="piano-book__np-time">
                      <span>0:00</span>
                      <span>0:00</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <button class="piano-book__close" type="button" aria-label="Close book">✕</button>

          <div class="piano-book__front-cover">
            <div class="piano-book__cover-spine"></div>
            <div class="piano-book__cover-pages"></div>
          </div>
          <div class="piano-book__resize"></div>
        </div>
      `;

      this.pagesEl = this.element.querySelector(".piano-book__pages");
      this.frontCoverEl = this.element.querySelector(".piano-book__front-cover");
      this.songListEl = this.element.querySelector(".piano-book__song-list");
      this.nowPlayingEl = this.element.querySelector(".piano-book__now-playing");
      this.emptyEl = this.element.querySelector(".piano-book__empty");
      this.closeBtn = this.element.querySelector(".piano-book__close");
      this.songCoverSelect = this.element.querySelector(".piano-book__cover-select");
      this.songModeBtns = this.element.querySelectorAll(".piano-book__mode");

      this.bindEvents();

      this.renderSongList();
      this.updateNowPlaying();
      this.populateCoverSelect();
      if (this.selectedCoverId) this.selectCover(this.selectedCoverId);
      this.setMode("both");

      this.hide();
    }

    bindEvents() {
      // Click the closed cover to open the book (physical 3D opening).
      this.element.addEventListener("click", (event) => {
        if (event.target.closest("button, select, .piano-book__resize")) return;
        if (!this.isOpen && !this.isClosing) this.open();
      });

      // Close button.
      this.closeBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        this.close();
      });

      // Click the dark backdrop (outside the book) to close.
      this.element.addEventListener("click", (event) => {
        if (event.target === this.element && this.isOpen && !this.isClosing) this.close();
      });

      // Pin controls.
      const pinToggle = this.element.querySelector(".piano-book__pin-toggle");
      if (pinToggle) pinToggle.addEventListener("click", () => this.togglePinSelected());

      const npPin = this.element.querySelector(".piano-book__np-btn--pin");
      if (npPin) npPin.addEventListener("click", (event) => {
        event.stopPropagation();
        this.togglePinSelected();
      });

      // Cover chooser.
      if (this.songCoverSelect) {
        this.songCoverSelect.addEventListener("change", (e) => {
          const cover = this.covers.find(c => c.id === e.target.value);
          if (cover) this.selectCover(cover.id);
        });
      }

      // Playback modes.
      this.songModeBtns.forEach(btn => {
        btn.addEventListener("click", () => this.setMode(btn.dataset.mode));
      });

      // Play/pause in now-playing. Controls the piano cover in cover-only
      // mode and the main track otherwise.
      const npPlay = this.element.querySelector(".piano-book__np-btn--play");
      if (npPlay) npPlay.addEventListener("click", () => {
        if (this.currentMode === "cover") {
          if (this.coverPlayer && this.coverPlayer.ready) {
            if (this.coverPlayer.audio.paused) {
              this.coverPlayer.applySeek(this.master.currentTime);
              this.coverPlayer.start();
            } else {
              this.coverPlayer.pause();
            }
          }
          return;
        }
        if (this.master.paused || this.master.ended) this.master.play();
        else this.master.pause();
      });

      this.bindDrag();
      this.bindPinch();

      // Re-measure the default position once the open/close scale transition
      // finishes, so placement uses the final visual size instead of a
      // mid-transition intermediate size.
      this.element.addEventListener("transitionend", (e) => {
        if (e.propertyName !== "transform") return;
        if (this.userPlaced) return;
        this.place();
      });

      // Click outside the open book (on the page) to close it.
      document.addEventListener("click", (e) => {
        if (!this.isOpen || this.isClosing) return;
        if (this.element.contains(e.target)) return;
        this.close();
      });

      this.bindResize();
    }

    bindResize() {
      const handle = this.element.querySelector(".piano-book__resize");
      if (!handle) return;

      const start = (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.isResizing = true;
        this.resizeStartX = e.clientX;
        this.resizeStartY = e.clientY;
        this.resizeStartW = this.element.offsetWidth;
        this.resizeStartH = this.element.offsetHeight;
        document.addEventListener("mousemove", move);
        document.addEventListener("mouseup", end);
      };

      const move = (e) => {
        if (!this.isResizing) return;
        const dx = e.clientX - this.resizeStartX;
        const dy = e.clientY - this.resizeStartY;
        let w = Math.max(300, this.resizeStartW + dx);
        let h = Math.max(200, this.resizeStartH + dy);
        this.element.style.width = w + "px";
        this.element.style.height = h + "px";
      };

      const end = () => {
        this.isResizing = false;
        document.removeEventListener("mousemove", move);
        document.removeEventListener("mouseup", end);
      };

      handle.addEventListener("mousedown", start);
    }

    bindDrag() {
      const start = (e) => {
        this.isDragging = true;
        this.hasMoved = false;
        this.startX = e.touches ? e.touches[0].clientX : e.clientX;
        this.startY = e.touches ? e.touches[0].clientY : e.clientY;
        const rect = this.element.getBoundingClientRect();
        this.dragLeft = rect.left;
        this.dragTop = rect.top;
        this.dragW = rect.width;
        this.dragH = rect.height;
        this.element.style.transition = "none";
        this.element.style.cursor = "grabbing";
        document.addEventListener("mousemove", move);
        document.addEventListener("mouseup", end);
        document.addEventListener("touchmove", move, { passive: false });
        document.addEventListener("touchend", end);
      };

      const move = (e) => {
        if (!this.isDragging) return;
        this.hasMoved = true;
        this.userPlaced = true; // user dragged it — remember their position
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        let left = this.dragLeft + (clientX - this.startX);
        let top = this.dragTop + (clientY - this.startY);
        // Keep the book on-screen using its current visual size.
        const w = this.dragW;
        const h = this.dragH;
        // Keep the book at least partially on-screen. If the book is bigger
        // than the viewport (e.g. on mobile), allow it to move into
        // negative coordinates so the bottom/right content becomes
        // reachable instead of being permanently clipped.
        const minLeft = Math.min(0, window.innerWidth - w);
        const maxLeft = Math.max(minLeft, window.innerWidth - w);
        const minTop = Math.min(0, window.innerHeight - h);
        left = Math.max(minLeft, Math.min(left, maxLeft));
        // Allow the book to slide off the bottom edge so you can drag it down
        // to see the page content underneath (it stays recoverable by dragging back up).
        top = Math.max(minTop, Math.min(top, window.innerHeight));
        this.element.style.left = left + "px";
        this.element.style.top = top + "px";
        if (e.cancelable) e.preventDefault();
      };

      const end = () => {
        this.isDragging = false;
        this.element.style.cursor = "default";
        this.element.style.transition = "";
        document.removeEventListener("mousemove", move);
        document.removeEventListener("mouseup", end);
        document.removeEventListener("touchmove", move);
        document.removeEventListener("touchend", end);
        if (!this.hasMoved) return;
        const suppressClick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          document.removeEventListener("click", suppressClick, true);
        };
        document.addEventListener("click", suppressClick, true);
        setTimeout(() => document.removeEventListener("click", suppressClick, true), 100);
      };

      this.element.addEventListener("mousedown", (e) => {
        if (e.target.closest("button, select, .piano-book__resize")) return;
        e.preventDefault();
        start(e);
      });
      this.element.addEventListener("touchstart", (e) => {
        if (e.target.closest("button, select, .piano-book__resize")) return;
        // Two fingers are reserved for pinch-to-scale; don't start a drag.
        if (e.touches && e.touches.length > 1) return;
        start(e);
      }, { passive: false });
    }

    /* ---- Pinch-to-scale: two fingers shrink/grow the book ---- */
    bindPinch() {
      let startDist = 0;
      let startScale = 1;

      const getDistance = (touches) => {
        const dx = touches[0].clientX - touches[1].clientX;
        const dy = touches[0].clientY - touches[1].clientY;
        return Math.hypot(dx, dy);
      };

      const apply = (scale) => {
        scale = Math.max(this.minScale, Math.min(this.maxScale, scale));
        this.pinchScale = scale;
        this.element.style.setProperty("--piano-user-scale", scale);
        // Pinch responds immediately; turn off the CSS open/close transition
        // for the duration of the gesture.
        this.element.style.transition = "none";
      };

      const endPinch = () => {
        if (!this.isPinching) return;
        this.isPinching = false;
        this.element.style.transition = "";
      };

      this.element.addEventListener("touchstart", (e) => {
        if (this.isDragging || e.touches.length !== 2) return;
        this.isPinching = true;
        startDist = getDistance(e.touches);
        startScale = this.pinchScale;
        e.preventDefault();
      }, { passive: false });

      this.element.addEventListener("touchmove", (e) => {
        if (!this.isPinching || e.touches.length !== 2) return;
        const dist = getDistance(e.touches);
        apply(startScale * (dist / startDist));
        e.preventDefault();
      }, { passive: false });

      this.element.addEventListener("touchend", endPinch);
      this.element.addEventListener("touchcancel", endPinch);
    }

    sortedCovers() {
      return [...this.covers].sort((a, b) => {
        if (a.pinned && b.pinned) return b.pinHeight - a.pinHeight;
        if (a.pinned) return -1;
        if (b.pinned) return 1;
        return 0;
      });
    }

    renderSongList() {
      this.songListEl.innerHTML = "";
      this.sortedCovers().forEach(cover => {
        const item = document.createElement("div");
        item.className = `piano-book__song${this.selectedCoverId === cover.id ? " is-selected" : ""}${cover.pinned ? " is-pinned" : ""}`;
        item.innerHTML = `
          <button class="piano-book__pin-btn" type="button" aria-label="${cover.pinned ? "Unpin" : "Pin"}" aria-pressed="${cover.pinned}">📌</button>
          <div class="piano-book__song-thumb">
            ${cover.cover ? `<img src="${cover.cover}" alt="${cover.title}">` : ""}
          </div>
          <div class="piano-book__song-info">
            <div class="piano-book__song-title">${this.escapeHtml(cover.title)}</div>
            <div class="piano-book__song-artist">${this.escapeHtml(cover.artist)}</div>
          </div>
          <div class="piano-book__song-meta">${Math.round(cover.duration || 0)}s</div>
        `;
        const pinBtn = item.querySelector(".piano-book__pin-btn");
        pinBtn.addEventListener("click", (event) => {
          event.stopPropagation();
          this.togglePin(cover.id);
        });
        item.addEventListener("click", () => this.selectCover(cover.id));
        this.songListEl.appendChild(item);
      });
    }

    togglePin(coverId) {
      const cover = this.covers.find(c => c.id === coverId);
      if (!cover) return;
      cover.pinned = !cover.pinned;
      cover.pinHeight = cover.pinned ? Date.now() : 0;
      this.renderSongList();
      this.updateNowPlaying();
    }

    togglePinSelected() {
      if (!this.selectedCoverId) return;
      this.togglePin(this.selectedCoverId);
    }

    populateCoverSelect() {
      if (!this.songCoverSelect) return;
      this.songCoverSelect.innerHTML = "";
      this.covers.forEach(cover => {
        const option = document.createElement("option");
        option.value = cover.id;
        option.textContent = `${cover.title} — ${cover.artist}`;
        if (cover.id === this.selectedCoverId) option.selected = true;
        this.songCoverSelect.appendChild(option);
      });
    }

    setMode(mode) {
      const prevMode = this.currentMode;
      this.currentMode = mode;
      const master = this.master || document.getElementById("audio");
      master.muted = mode === "cover" && this.coverPlayer && this.coverPlayer.ready;
      if (this.coverPlayer) this.coverPlayer.setEnabled(mode !== "original");

      if (mode === "cover") {
        if (this.coverPlayer && this.coverPlayer.ready && this.coverPlayer.audio.paused) {
          this.pianoMasterSrc = master.currentSrc;
          this.coverPlayer.start();
          this.pianoAutoPlay = true;
        } else if (this.coverPlayer && !this.coverPlayer.ready) {
          // Cover audio isn't ready yet: keep the master audible until it
          // loads, then mute + start the cover so the user never hears silence.
          const onReady = () => {
            if (this.currentMode !== "cover") return;
            master.muted = true;
            if (this.coverPlayer && this.coverPlayer.ready && this.coverPlayer.audio.paused) {
              this.pianoMasterSrc = master.currentSrc;
              this.coverPlayer.start();
              this.pianoAutoPlay = true;
            }
            this.coverPlayer.audio.removeEventListener("loadedmetadata", onReady);
          };
          this.coverPlayer.audio.addEventListener("loadedmetadata", onReady);
        }
      } else if (prevMode === "cover" && this.pianoAutoPlay) {
        // Leaving piano-only: if the main track is the same song and still
        // paused, bring it back in sync so Both/Original is audible again.
        this.pianoAutoPlay = false;
        if (master.paused && this.coverPlayer && !this.coverPlayer.audio.paused &&
            master.currentSrc === this.pianoMasterSrc) {
          this.coverPlayer.applySeek(this.coverPlayer.audio.currentTime);
          master.currentTime = this.coverPlayer.audio.currentTime;
          const p = master.play();
          if (p && typeof p.catch === "function") p.catch(() => {});
        }
      }

      this.songModeBtns.forEach(btn => {
        const active = btn.dataset.mode === mode;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
      if (window.fromStartPianoVisualizer) {
        window.fromStartPianoVisualizer.setEnabled(this.visualizerEnabled !== false && mode !== "original");
      }
    }

    selectCover(coverId) {
      console.log("[PianoBook] selectCover", { coverId, currentMode: this.currentMode, masterPaused: this.master.paused, masterEnded: this.master.ended });
      this.selectedCoverId = coverId;
      const cover = this.covers.find(c => c.id === coverId);
      if (!cover) return;
      this.renderSongList();
      if (this.coverPlayer) {
        this.coverPlayer.loadCover(cover);
        // Start playback if master is playing and cover mode is enabled.
        if (!this.master.paused && !this.master.ended && this.currentMode !== "original") {
          this.coverPlayer.start();
        }
      }
      this.updateNowPlaying();
    }

    _activeAudio() {
      if (this.currentMode === "cover" && this.coverPlayer && this.coverPlayer.ready) {
        return this.coverPlayer.audio;
      }
      return this.master;
    }

    _isActivePlaying() {
      const audio = this._activeAudio();
      return !!(audio && !audio.paused && !audio.ended);
    }

    updateNowPlaying() {
      const pinToggle = this.element.querySelector(".piano-book__pin-toggle");
      const npPlay = this.element.querySelector(".piano-book__np-btn--play");
      const npPin = this.element.querySelector(".piano-book__np-btn--pin");
      const master = this.master;

      if (!this.selectedCoverId) {
        if (this.emptyEl) this.emptyEl.style.display = "flex";
        if (this.nowPlayingEl) this.nowPlayingEl.style.display = "none";
        if (pinToggle) {
          pinToggle.classList.remove("is-pinned");
          pinToggle.setAttribute("aria-pressed", "false");
        }
        if (npPlay) npPlay.textContent = "▶";
        if (npPin) npPin.classList.remove("is-pinned");
        return;
      }

      const cover = this.covers.find(c => c.id === this.selectedCoverId);
      if (!cover) return;

      if (this.emptyEl) this.emptyEl.style.display = "none";
      if (this.nowPlayingEl) this.nowPlayingEl.style.display = "flex";

      if (pinToggle) {
        pinToggle.classList.toggle("is-pinned", cover.pinned);
        pinToggle.setAttribute("aria-pressed", String(cover.pinned));
      }

      const coverImg = this.element.querySelector(".piano-book__np-cover-img");
      const title = this.element.querySelector(".piano-book__np-title");
      const artist = this.element.querySelector(".piano-book__np-artist");

      if (coverImg) {
        coverImg.innerHTML = cover.cover
          ? `<img src="${cover.cover}" alt="${cover.title}">`
          : "";
      }
      if (title) title.textContent = cover.title;
      if (artist) artist.textContent = cover.artist;

      if (npPlay) npPlay.textContent = this._isActivePlaying() ? "Ⅱ" : "▶";
      if (npPin) {
        npPin.classList.toggle("is-pinned", cover.pinned);
        npPin.setAttribute("aria-pressed", String(cover.pinned));
      }

      this.updateProgress();
    }

    updateProgress() {
      const audio = this._activeAudio();
      if (!audio) return;
      const bar = this.element.querySelector(".piano-book__np-progress-bar");
      const timeSpans = this.element.querySelectorAll(".piano-book__np-time span");
      const npPlay = this.element.querySelector(".piano-book__np-btn--play");
      if (!bar || !timeSpans.length) return;

      const current = audio.currentTime || 0;
      const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
      const pct = duration > 0 ? (current / duration) * 100 : 0;
      bar.style.width = `${pct}%`;
      if (timeSpans[0]) timeSpans[0].textContent = this.formatTime(current);
      if (timeSpans[1]) timeSpans[1].textContent = this.formatTime(duration);
      if (npPlay) npPlay.textContent = this._isActivePlaying() ? "Ⅱ" : "▶";
    }

    formatTime(seconds) {
      const total = Math.max(0, Math.floor(seconds || 0));
      const m = Math.floor(total / 60);
      const s = total % 60;
      return `${m}:${String(s).padStart(2, "0")}`;
    }

    escapeHtml(text) {
      const div = document.createElement("div");
      div.textContent = text;
      return div.innerHTML;
    }

    place() {
      // Once the user has manually dragged the book, keep their position.
      if (this.userPlaced) return;
      // Use getBoundingClientRect() (transformed visual size) so the initial
      // position accounts for the open/closed scale. offsetHeight ignores
      // CSS transforms and would place a scaled-down closed book too high,
      // leaving a large gap at the bottom and making downward drag feel capped.
      const rect = this.element.getBoundingClientRect();
      const w = (rect.width && rect.width > 0) ? rect.width : 640;
      const h = (rect.height && rect.height > 0) ? rect.height : 440;
      // Default to the right side of the screen, with a small gap above the
      // bottom edge so the book sits flush-ish when first shown.
      this.element.style.left = Math.max(0, window.innerWidth - w - 40) + "px";
      this.element.style.top = Math.max(0, window.innerHeight - h - 120) + "px";
    }

    open() {
      if (this.isOpen || this.isClosing) return;
      this.isOpen = true;
      this.isClosing = false;
      this.element.style.display = "block";
      // Kick the closed→open animation on the next frame.
      requestAnimationFrame(() => {
        this.element.classList.add("is-open");
        // Re-measure now that the open scale (1) is applied so the book is
        // positioned for its OPEN size, leaving a consistent gap at the bottom
        // and making downward drag reach the bottom edge.
        this.place();
      });
      this.updateNowPlaying();
      this.startProgressLoop();
    }

    close() {
      if (!this.isOpen || this.isClosing) return;
      this.isClosing = true;
      this.element.classList.remove("is-open");
      setTimeout(() => {
        this.isOpen = false;
        this.isClosing = false;
        this.element.classList.remove("is-open");
        this.stopProgressLoop();
        // Return to the closed-book state (still visible), don't hide.
        // The book is hidden only when the song stops playing.
      }, 820);
    }

    show() {
      this.element.style.display = "block";
      this.place();
      this.element.classList.remove("is-open", "is-closing");
    }

    hide() {
      this.element.style.display = "none";
      this.element.classList.remove("is-open", "is-closing");
      this.isOpen = false;
      this.isClosing = false;
      this.stopProgressLoop();
    }

    startProgressLoop() {
      this.stopProgressLoop();
      const tick = () => {
        this.updateProgress();
        this._progressRaf = requestAnimationFrame(tick);
      };
      tick();
    }

    stopProgressLoop() {
      if (this._progressRaf) {
        cancelAnimationFrame(this._progressRaf);
        this._progressRaf = null;
      }
    }

    destroy() {
      this.stopProgressLoop();
      if (this.element && this.element.parentNode) {
        this.element.parentNode.removeChild(this.element);
      }
    }
  }

  window.PianoBook = PianoBook;
})();
