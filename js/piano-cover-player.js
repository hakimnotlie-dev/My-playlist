/*
 * My Playlist — Piano Cover Player
 * Reusable WAV/MIDI cover player that syncs to the master #audio element.
 * Loads MIDI note data from a JS manifest entry for the visualizer.
 */

(function () {
  "use strict";

  class PianoCoverPlayer {
    constructor(masterAudio, options = {}) {
      if (!(masterAudio instanceof HTMLAudioElement)) {
        throw new Error("A valid master audio element is required.");
      }

      this.master = masterAudio;

      this.audio = new Audio(options.src || "");
      this.audio.preload = "auto";
      this.audio.loop = false;

      this.enabled = true;
      this.volume = Number(options.volume) || 0.5;
      this.offset = 0;

      this.ready = false;
      this.destroyed = false;
      this.pendingSeek = null;

      this.notes = [];
      this.currentCoverId = null;

      this.audio.volume = this.volume;

      this.handleMasterPlay = this.handleMasterPlay.bind(this);
      this.handleMasterPause = this.handleMasterPause.bind(this);
      this.handleMasterSeeking = this.handleMasterSeeking.bind(this);
      this.handleMasterSeeked = this.handleMasterSeeked.bind(this);
      this.handleMasterRateChange = this.handleMasterRateChange.bind(this);
      this.handleMasterEnded = this.handleMasterEnded.bind(this);
      this.handleMasterTimeUpdate = this.handleMasterTimeUpdate.bind(this);

      console.log("[PianoCoverPlayer] constructor", { src: options.src, volume: options.volume });

      this.audio.addEventListener("loadedmetadata", () => {
        this.ready = true;
        console.log("[PianoCoverPlayer] loadedmetadata", { ready: this.ready, src: this.audio.currentSrc, duration: this.audio.duration, enabled: this.enabled, masterPaused: this.master.paused, masterEnded: this.master.ended });

        if (this.pendingSeek !== null) {
          this.applySeek(this.pendingSeek);
          this.pendingSeek = null;
        }

        // If cover playback is enabled and master is playing, start the cover now that audio is ready.
        if (this.enabled && !this.master.paused && !this.master.ended) {
          console.log("[PianoCoverPlayer] loadedmetadata: auto-starting cover playback");
          this.start();
        }
      });

      this.audio.addEventListener("error", () => {
        console.error("Piano cover WAV could not be loaded:", this.audio.currentSrc, "error:", this.audio.error);
      });

      this.master.addEventListener("play", this.handleMasterPlay);
      this.master.addEventListener("pause", this.handleMasterPause);
      this.master.addEventListener("seeking", this.handleMasterSeeking);
      this.master.addEventListener("seeked", this.handleMasterSeeked);
      this.master.addEventListener("ratechange", this.handleMasterRateChange);
      this.master.addEventListener("ended", this.handleMasterEnded);
      this.master.addEventListener("timeupdate", this.handleMasterTimeUpdate);
    }

    loadCover(cover) {
      if (this.destroyed) return;

      this.currentCoverId = cover.id;
      this.notes = [];
      this.ready = false;
      console.log("[PianoCoverPlayer] loadCover", { coverId: cover.id, wav: cover.wav, folder: cover.folder, midi: cover.midi });

      const midiUrl = cover.midi
        ? (cover.midi.startsWith("http://") || cover.midi.startsWith("https://") || cover.midi.startsWith("/")
            ? cover.midi
            : (cover.folder ? cover.folder + "/" : "") + cover.midi)
        : "";
      if (midiUrl) {
        const script = document.createElement("script");
        script.src = midiUrl;
        script.onload = () => {
          if (Array.isArray(window.pianoNotes)) {
            this.setNotes(window.pianoNotes);
          }
        };
        script.onerror = () => {
          console.error("Piano cover MIDI script failed to load:", midiUrl);
        };
        document.head.appendChild(script);
      }

      this.audio.src = (cover.folder ? cover.folder + "/" : "") + (cover.wav || cover.src || "");
      console.log("[PianoCoverPlayer] audio.src set to:", this.audio.src);
      this.audio.load();
    }

    setNotes(notes) {
      this.notes = (Array.isArray(notes) ? notes : [])
        .filter(note =>
          Number.isFinite(note.midi) && Number.isFinite(note.startTime) &&
          Number.isFinite(note.endTime) && note.endTime > note.startTime
        )
        .slice()
        .sort((a, b) => a.startTime - b.startTime);
    }

    getPianoTime(masterTime = this.master.currentTime) {
      return Math.max(0, masterTime - this.offset);
    }

    applySeek(masterTime) {
      if (!this.ready) {
        this.pendingSeek = masterTime;
        return;
      }

      const target = this.getPianoTime(masterTime);
      const duration = Number.isFinite(this.audio.duration)
        ? this.audio.duration
        : target;

      this.audio.currentTime = Math.min(target, duration);
    }

    async start() {
      console.log("[PianoCoverPlayer] start()", { destroyed: this.destroyed, enabled: this.enabled, ready: this.ready, masterPaused: this.master.paused, masterEnded: this.master.ended });
      if (this.destroyed || !this.enabled) {
        console.log("[PianoCoverPlayer] start() aborted: destroyed or not enabled");
        return;
      }

      // If audio isn't ready yet, loadedmetadata handler will call start() again.
      if (!this.ready) {
        console.log("[PianoCoverPlayer] start() aborted: not ready");
        return;
      }

      this.audio.playbackRate = this.master.playbackRate;
      this.audio.volume = this.volume;

      this.applySeek(this.master.currentTime);

      try {
        await this.audio.play();
        console.log("[PianoCoverPlayer] play() succeeded, audio.currentTime:", this.audio.currentTime);
      } catch (error) {
        console.error("Piano cover playback failed:", error);
      }
    }

    pause() {
      this.audio.pause();
    }

    stop() {
      this.audio.pause();

      try {
        this.audio.currentTime = 0;
      } catch (_) {
        this.pendingSeek = 0;
      }
    }

    setEnabled(enabled) {
      this.enabled = Boolean(enabled);
      console.log("[PianoCoverPlayer] setEnabled", { enabled: this.enabled, masterPaused: this.master.paused, masterEnded: this.master.ended, ready: this.ready });

      if (!this.enabled) {
        this.pause();
        return;
      }

      if (!this.master.paused && !this.master.ended) {
        this.start();
      }
    }

    setVolume(value) {
      const number = Number(value);

      if (!Number.isFinite(number)) return;

      this.volume = Math.max(0, Math.min(1, number));
      this.audio.volume = this.volume;
    }

    setOffset(seconds) {
      const number = Number(seconds);

      if (!Number.isFinite(number)) return;

      this.offset = Math.max(-10, Math.min(10, number));

      this.applySeek(this.master.currentTime);
    }

    handleMasterPlay() {
      console.log("[PianoCoverPlayer] handleMasterPlay", { enabled: this.enabled, ready: this.ready, masterPaused: this.master.paused, masterEnded: this.master.ended });
      if (this.enabled) {
        this.start();
      }
    }

    handleMasterPause() {
      this.pause();
    }

    handleMasterSeeking() {
      this.pause();
    }

    handleMasterSeeked() {
      this.applySeek(this.master.currentTime);

      if (!this.master.paused && this.enabled) {
        this.start();
      }
    }

    handleMasterRateChange() {
      this.audio.playbackRate = this.master.playbackRate;
    }

    handleMasterEnded() {
      this.pause();
    }

    handleMasterTimeUpdate() {
      if (!this.enabled || this.audio.paused || !this.ready) return;

      const target = this.getPianoTime();
      const difference = target - this.audio.currentTime;

      if (Math.abs(difference) > 0.30) {
        this.audio.currentTime = Math.max(0, target);
      }
    }

    destroy() {
      if (this.destroyed) return;

      this.stop();

      this.master.removeEventListener("play", this.handleMasterPlay);
      this.master.removeEventListener("pause", this.handleMasterPause);
      this.master.removeEventListener("seeking", this.handleMasterSeeking);
      this.master.removeEventListener("seeked", this.handleMasterSeeked);
      this.master.removeEventListener("ratechange", this.handleMasterRateChange);
      this.master.removeEventListener("ended", this.handleMasterEnded);
      this.master.removeEventListener("timeupdate", this.handleMasterTimeUpdate);

      this.audio.removeAttribute("src");
      this.audio.load();

      this.destroyed = true;
    }
  }

  window.PianoCoverPlayer = PianoCoverPlayer;
})();
