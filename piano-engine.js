
/*
 * My Playlist — From The Start Piano Engine
 * Uses the existing Cover Studio WAV.
 * The original song audio is the master timeline.
 *
 * This file does not modify the main player.
 */

(function () {
  "use strict";

  class FromTheStartPiano {
    constructor(masterAudio, options = {}) {
      if (!(masterAudio instanceof HTMLAudioElement)) {
        throw new Error("A valid master audio element is required.");
      }

      this.master = masterAudio;

      this.audio = new Audio(
        options.src ||
        "piano-covers/from-the-start/mysong8_Take%2010.wav"
      );

      this.audio.preload = "auto";
      this.audio.loop = false;

      this.enabled = true;
      this.volume = 0.45;
      this.offset = 0;

      this.ready = false;
      this.destroyed = false;
      this.pendingSeek = null;

      this.audio.volume = this.volume;

      this.handleMasterPlay = this.handleMasterPlay.bind(this);
      this.handleMasterPause = this.handleMasterPause.bind(this);
      this.handleMasterSeeking = this.handleMasterSeeking.bind(this);
      this.handleMasterSeeked = this.handleMasterSeeked.bind(this);
      this.handleMasterRateChange = this.handleMasterRateChange.bind(this);
      this.handleMasterEnded = this.handleMasterEnded.bind(this);
      this.handleMasterTimeUpdate = this.handleMasterTimeUpdate.bind(this);

      this.audio.addEventListener("loadedmetadata", () => {
        this.ready = true;

        if (this.pendingSeek !== null) {
          this.applySeek(this.pendingSeek);
          this.pendingSeek = null;
        }
      });

      this.audio.addEventListener("error", () => {
        console.error(
          "Piano WAV could not be loaded:",
          this.audio.currentSrc
        );
      });

      this.master.addEventListener("play", this.handleMasterPlay);
      this.master.addEventListener("pause", this.handleMasterPause);
      this.master.addEventListener("seeking", this.handleMasterSeeking);
      this.master.addEventListener("seeked", this.handleMasterSeeked);
      this.master.addEventListener("ratechange", this.handleMasterRateChange);
      this.master.addEventListener("ended", this.handleMasterEnded);
      this.master.addEventListener("timeupdate", this.handleMasterTimeUpdate);

      this.audio.load();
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
      if (this.destroyed || !this.enabled) return;

      this.audio.playbackRate = this.master.playbackRate;
      this.audio.volume = this.volume;

      this.applySeek(this.master.currentTime);

      try {
        await this.audio.play();
      } catch (error) {
        console.error("Piano playback failed:", error);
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

      // Correct substantial drift only.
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

  window.FromTheStartPiano = FromTheStartPiano;
})();
