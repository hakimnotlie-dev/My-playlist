/*
 * My Playlist — Piano Songbook UI
 * Full-screen open book view shown immediately when opened.
 * Left page: song list (paper cut-out blocks, pin-based ordering).
 * Right page: piano cover display + now playing controls.
 * Open/close scale animation.
 */

(function () {
  "use strict";

  class PianoSongbook {
    constructor(options = {}) {
      this.coverPlayer = options.coverPlayer || null;
      this.floatUI = options.floatUI || null;
      this.covers = (options.covers || window.pianoCovers || []).map(c => Object.assign({}, c, {
        pinned: c.pinned || false,
        pinHeight: c.pinHeight || 0
      }));
      this.selectedCoverId = options.selectedCoverId || null;

      this.element = null;
      this.leftPage = null;
      this.rightPage = null;
      this.songListEl = null;
      this.nowPlayingEl = null;
      this.emptyEl = null;
      this.bookWrapEl = null;

      this.isOpen = false;
      this.isClosing = false;
      this.currentMode = "both";
      this.visualizerEnabled = true;

      this.createUI();
    }

    createUI() {
      this.element = document.createElement("div");
      this.element.className = "piano-songbook";
      this.element.innerHTML = `
        <button class="piano-songbook__close" type="button" aria-label="Close book">✕</button>

        <div class="piano-songbook__book-wrap">
          <div class="piano-songbook__book">
            <div class="piano-songbook__pages">
              <div class="piano-songbook__page piano-songbook__page--left">
                <div class="piano-songbook__page-header">
                  <h2 class="piano-songbook__page-title">Piano Covers</h2>
                  <p class="piano-songbook__page-subtitle">Pinned songs play first · ${this.covers.length} covers</p>
                </div>
                <div class="piano-songbook__song-list"></div>
              </div>
              <div class="piano-songbook__spine"></div>
              <div class="piano-songbook__page piano-songbook__page--right">
                <div class="piano-songbook__right-content">
                  <div class="piano-songbook__right-header">
                    <div>
                      <h2 class="piano-songbook__right-title">Now Playing</h2>
                      <p class="piano-songbook__right-subtitle">Piano cover player</p>
                    </div>
                    <button class="piano-songbook__pin-toggle" type="button" aria-label="Pin song" aria-pressed="false">📌</button>
                    <select class="piano-songbook__cover-select" aria-label="Choose piano cover"></select>
                    <div class="piano-songbook__modes" aria-label="Playback mode">
                      <button class="piano-songbook__mode piano-songbook__mode--both" type="button" data-mode="both" aria-pressed="true">Both</button>
                      <button class="piano-songbook__mode piano-songbook__mode--original" type="button" data-mode="original" aria-pressed="false">Original</button>
                      <button class="piano-songbook__mode piano-songbook__mode--cover" type="button" data-mode="cover" aria-pressed="false">Piano</button>
                    </div>
                  </div>
                  <div class="piano-songbook__right-body">
                    <div class="piano-songbook__empty">
                      <div class="piano-songbook__empty-icon">📖</div>
                      <h3 class="piano-songbook__empty-title">Choose a cover</h3>
                      <p class="piano-songbook__empty-desc">Select a piano cover from the left page.</p>
                    </div>
                    <div class="piano-songbook__now-playing" style="display:none">
                      <div class="piano-songbook__np-cover">
                        <div class="piano-songbook__np-cover-img"></div>
                        <div class="piano-songbook__np-cover-glare"></div>
                      </div>
                      <div class="piano-songbook__np-info">
                        <div class="piano-songbook__np-title"></div>
                        <div class="piano-songbook__np-artist"></div>
                        <div class="piano-songbook__np-controls">
                          <button class="piano-songbook__np-btn piano-songbook__np-btn--play" type="button" aria-label="Play/Pause">▶</button>
                          <button class="piano-songbook__np-btn piano-songbook__np-btn--pin" type="button" aria-label="Pin song">📌</button>
                        </div>
                      </div>
                      <div class="piano-songbook__np-progress">
                        <div class="piano-songbook__np-progress-bar"></div>
                      </div>
                      <div class="piano-songbook__np-time">
                        <span>0:00</span>
                        <span>0:00</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;

      this.bookWrapEl = this.element.querySelector(".piano-songbook__book-wrap");
      this.leftPage = this.element.querySelector(".piano-songbook__page--left");
      this.rightPage = this.element.querySelector(".piano-songbook__page--right");
      this.songListEl = this.element.querySelector(".piano-songbook__song-list");
      this.nowPlayingEl = this.element.querySelector(".piano-songbook__now-playing");
      this.emptyEl = this.element.querySelector(".piano-songbook__empty");
      this.songCoverSelect = this.element.querySelector(".piano-songbook__cover-select");
      this.songModeBtns = this.element.querySelectorAll(".piano-songbook__mode");

      const closeBtn = this.element.querySelector(".piano-songbook__close");
      closeBtn.addEventListener("click", () => this.close());

      this.element.addEventListener("click", (event) => {
        if (event.target === this.element) this.close();
      });

      const pinToggle = this.element.querySelector(".piano-songbook__pin-toggle");
      pinToggle.addEventListener("click", () => {
        this.togglePinSelected();
      });

      const songCoverSelect = this.element.querySelector(".piano-songbook__cover-select");
      songCoverSelect.addEventListener("change", (e) => {
        const coverId = e.target.value;
        const cover = this.covers.find(c => c.id === coverId);
        if (cover) {
          this.selectCover(cover.id);
        }
      });

      const songModeBtns = this.element.querySelectorAll(".piano-songbook__mode");
      songModeBtns.forEach(btn => {
        btn.addEventListener("click", () => {
          this.setMode(btn.dataset.mode);
        });
      });

      const npPlay = this.element.querySelector(".piano-songbook__np-btn--play");
      npPlay.addEventListener("click", () => {
        const master = document.getElementById("audio");
        if (master.paused || master.ended) {
          master.play();
        } else {
          master.pause();
        }
      });

      const npPin = this.element.querySelector(".piano-songbook__np-btn--pin");
      npPin.addEventListener("click", (event) => {
        event.stopPropagation();
        this.togglePinSelected();
      });

      this.renderSongList();
      this.updateNowPlaying();
      this.populateCoverSelect();
      this.setMode("both");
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
        item.className = `piano-songbook__song${this.selectedCoverId === cover.id ? " is-selected" : ""}${cover.pinned ? " is-pinned" : ""}`;
        item.innerHTML = `
          <button class="piano-songbook__pin-btn" type="button" aria-label="${cover.pinned ? "Unpin" : "Pin"}" aria-pressed="${cover.pinned}">📌</button>
          <div class="piano-songbook__song-thumb">
            ${cover.cover ? `<img src="${cover.cover}" alt="${cover.title}">` : ""}
          </div>
          <div class="piano-songbook__song-info">
            <div class="piano-songbook__song-title">${this.escapeHtml(cover.title)}</div>
            <div class="piano-songbook__song-artist">${this.escapeHtml(cover.artist)}</div>
          </div>
          <div class="piano-songbook__song-meta">${Math.round(cover.duration || 0)}s</div>
        `;

        const pinBtn = item.querySelector(".piano-songbook__pin-btn");
        pinBtn.addEventListener("click", (event) => {
          event.stopPropagation();
          this.togglePin(cover.id);
        });

        item.addEventListener("click", () => {
          this.selectCover(cover.id);
        });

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

      if (this.floatUI && typeof this.floatUI.updatePins === "function") {
        this.floatUI.updatePins(this.covers);
      }
      if (this.floatUI && typeof this.floatUI.populateCoverSelect === "function") {
        this.floatUI.populateCoverSelect(this.covers);
      }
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
        if (cover.id === this.selectedCoverId) {
          option.selected = true;
        }
        this.songCoverSelect.appendChild(option);
      });
    }

    setMode(mode) {
      this.currentMode = mode;
      const master = document.getElementById("audio");
      master.muted = mode === "cover";
      if (this.coverPlayer) {
        this.coverPlayer.setEnabled(mode !== "original");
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
      this.selectedCoverId = coverId;
      const cover = this.covers.find(c => c.id === coverId);
      if (!cover) return;

      this.renderSongList();

      if (this.coverPlayer) {
        this.coverPlayer.loadCover(cover);
      }

      this.updateNowPlaying();
    }

    updateNowPlaying() {
      const pinToggle = this.element.querySelector(".piano-songbook__pin-toggle");
      const npPlay = this.element.querySelector(".piano-songbook__np-btn--play");
      const npPin = this.element.querySelector(".piano-songbook__np-btn--pin");
      const master = document.getElementById("audio");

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

      const coverImg = this.element.querySelector(".piano-songbook__np-cover-img");
      const title = this.element.querySelector(".piano-songbook__np-title");
      const artist = this.element.querySelector(".piano-songbook__np-artist");

      if (coverImg) {
        coverImg.innerHTML = cover.cover
          ? `<img src="${cover.cover}" alt="${cover.title}">`
          : "";
      }
      if (title) title.textContent = cover.title;
      if (artist) artist.textContent = cover.artist;

      if (npPlay) npPlay.textContent = (master.paused || master.ended) ? "▶" : "Ⅱ";
      if (npPin) {
        npPin.classList.toggle("is-pinned", cover.pinned);
        npPin.setAttribute("aria-pressed", String(cover.pinned));
      }

      this.updateProgress();
    }

    updateProgress() {
      if (!this.coverPlayer || !this.coverPlayer.audio) return;

      const bar = this.element.querySelector(".piano-songbook__np-progress-bar");
      const timeSpans = this.element.querySelectorAll(".piano-songbook__np-time span");
      const npPlay = this.element.querySelector(".piano-songbook__np-btn--play");
      const master = document.getElementById("audio");

      if (!bar || !timeSpans.length) return;

      const audio = this.coverPlayer.audio;
      const current = audio.currentTime || 0;
      const duration = Number.isFinite(audio.duration) ? audio.duration : 0;

      const pct = duration > 0 ? (current / duration) * 100 : 0;
      bar.style.width = `${pct}%`;

      if (timeSpans[0]) timeSpans[0].textContent = this.formatTime(current);
      if (timeSpans[1]) timeSpans[1].textContent = this.formatTime(duration);
      if (npPlay) npPlay.textContent = (master.paused || master.ended) ? "▶" : "Ⅱ";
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

    open() {
      this.isOpen = true;
      this.isClosing = false;
      this.element.classList.add("is-open");
      this.element.classList.remove("is-closing");
      this.updateNowPlaying();
      this.startProgressLoop();

      if (this.floatUI) {
        this.floatUI.hide();
      }
    }

    close() {
      if (this.isClosing) return;
      this.isClosing = true;

      this.element.classList.add("is-closing");

      setTimeout(() => {
        this.isOpen = false;
        this.isClosing = false;
        this.element.classList.remove("is-open", "is-closing");
        this.stopProgressLoop();

        if (this.floatUI) {
          this.floatUI.show();
        }
      }, 600);
    }

    show() {
      this.element.style.display = "block";
    }

    hide() {
      this.element.style.display = "none";
      if (this.isOpen) {
        this.isOpen = false;
        this.stopProgressLoop();
      }
    }

    togglePage() {
      if (!this.isOpen) return;
      const turning = this.leftPage.classList.contains("turning");
      if (!turning) {
        this.leftPage.classList.toggle("turning");
        this.rightPage.classList.toggle("turning");
      }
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

  window.PianoSongbook = PianoSongbook;
})();
