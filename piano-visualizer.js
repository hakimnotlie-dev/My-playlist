(function () {
  "use strict";

  const master = document.getElementById("audio");
  const sourceNotes = window.pianoNotes;
  if (!master || !Array.isArray(sourceNotes) || !sourceNotes.length) {
    console.warn("From The Start visualizer: piano note data or master audio is missing.");
    return;
  }

  const canvas = document.createElement("canvas");
  canvas.id = "fromStartPianoBackground";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);

  const ctx = canvas.getContext("2d", { alpha: true });
  const LOOK_AHEAD = 2.5;
  const KEY_HEIGHT = 76;
  const PITCH_COLORS = [
    "#9a91ff", "#7ccdf4", "#75ddd1", "#a9df91", "#efd27e", "#f1ad83",
    "#ed96b8", "#c19df4", "#89aff5", "#7edce8", "#addb91", "#e8a6d4"
  ];
  const isBlack = midi => [1, 3, 6, 8, 10].includes(midi % 12);

  let notes = [];
  let whiteKeys = [];
  let keyMap = new Map();
  let minMidi = 21;
  let maxMidi = 108;

  function buildNotes(source) {
    return (Array.isArray(source) ? source : [])
      .filter(note => Number.isFinite(note.midi) && Number.isFinite(note.startTime) &&
        Number.isFinite(note.endTime) && note.endTime > note.startTime)
      .slice()
      .sort((a, b) => a.startTime - b.startTime);
  }

  function buildKeyMap(noteList) {
    if (!noteList.length) return { whiteKeys: [], keyMap: new Map(), minMidi: 21, maxMidi: 108 };

    const nextMinMidi = Math.max(21, Math.floor(Math.min(...noteList.map(n => n.midi)) / 12) * 12);
    const nextMaxMidi = Math.min(108, Math.ceil((Math.max(...noteList.map(n => n.midi)) + 1) / 12) * 12 - 1);
    const nextWhiteKeys = [];
    const nextKeyMap = new Map();
    let nextWhiteIndex = 0;
    for (let midi = nextMinMidi; midi <= nextMaxMidi; midi++) {
      if (!isBlack(midi)) {
        nextWhiteKeys.push({ midi, index: nextWhiteIndex });
        nextKeyMap.set(midi, { index: nextWhiteIndex, black: false });
        nextWhiteIndex++;
      }
    }
    for (let midi = nextMinMidi; midi <= nextMaxMidi; midi++) {
      if (isBlack(midi) && nextKeyMap.has(midi - 1)) {
        nextKeyMap.set(midi, { index: nextKeyMap.get(midi - 1).index, black: true });
      }
    }
    return { whiteKeys: nextWhiteKeys, keyMap: nextKeyMap, minMidi: nextMinMidi, maxMidi: nextMaxMidi };
  }

  notes = buildNotes(sourceNotes);
  if (!notes.length) {
    console.warn("From The Start visualizer: no valid piano notes found.");
  }

  const keyMapResult = buildKeyMap(notes);
  whiteKeys = keyMapResult.whiteKeys;
  keyMap = keyMapResult.keyMap;
  minMidi = keyMapResult.minMidi;
  maxMidi = keyMapResult.maxMidi;

  let enabled = false;
  let songActive = false;
  let raf = 0;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let activeKeys = new Set();
  let leadInActive = false;
  let leadInStartedAt = 0;
  let leadInSeconds = 2.5;

  function keyRect(midi, keyboardTop) {
    const info = keyMap.get(midi);
    if (!info || !whiteKeys.length) return null;
    const whiteWidth = width / whiteKeys.length;
    return info.black
      ? { x: (info.index + 1) * whiteWidth - whiteWidth * 0.31, y: keyboardTop,
          w: whiteWidth * 0.62, h: KEY_HEIGHT * 0.64 }
      : { x: info.index * whiteWidth, y: keyboardTop, w: whiteWidth, h: KEY_HEIGHT };
  }

  function resize() {
    const nextWidth = window.innerWidth;
    const nextHeight = window.innerHeight;
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
    if (nextWidth === width && nextHeight === height && nextDpr === dpr) return;
    width = nextWidth;
    height = nextHeight;
    dpr = nextDpr;
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  function draw() {
    if (!enabled || !songActive || !width || !height || (master.paused && !leadInActive)) {
      if (width && height) ctx.clearRect(0, 0, width, height);
      return;
    }
    const now = leadInActive
      ? Math.min(0, (performance.now() - leadInStartedAt) / 1000 - leadInSeconds)
      : (master.currentTime || 0);
    const keyboardTop = height - KEY_HEIGHT;
    const pxPerSecond = keyboardTop / LOOK_AHEAD;
    activeKeys = new Set();
    ctx.clearRect(0, 0, width, height);

    // A light tint keeps the moving notes readable without covering the playlist.
    ctx.fillStyle = "rgba(7, 11, 22, 0.18)";
    ctx.fillRect(0, 0, width, height);

    const whiteWidth = width / whiteKeys.length;
    ctx.strokeStyle = "rgba(165, 180, 220, 0.10)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= whiteKeys.length; i++) {
      const x = i * whiteWidth;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, keyboardTop);
      ctx.stroke();
    }

    for (const note of notes) {
      if (note.startTime > now + LOOK_AHEAD) break;
      if (note.endTime <= now) continue;
      if (note.startTime <= now) activeKeys.add(note.midi);
      const key = keyRect(note.midi, keyboardTop);
      if (!key) continue;
      const yStart = keyboardTop - (note.startTime - now) * pxPerSecond;
      const yEnd = keyboardTop - (note.endTime - now) * pxPerSecond;
      const top = Math.max(0, Math.min(yStart, yEnd));
      const bottom = Math.min(keyboardTop, Math.max(yStart, yEnd));
      if (bottom <= top) continue;
      const color = PITCH_COLORS[note.midi % 12];
      const x = key.x + key.w * (isBlack(note.midi) ? 0.12 : 0.13);
      const noteWidth = key.w * (isBlack(note.midi) ? 0.76 : 0.74);
      const alpha = 0.48 + Math.max(0, Math.min(1, note.velocity || 0.5)) * 0.36;
      ctx.globalAlpha = alpha;
      ctx.shadowColor = color;
      ctx.shadowBlur = 12;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x, top, Math.max(2, noteWidth), Math.max(2, bottom - top), Math.min(5, noteWidth / 3));
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(x + 2, top + 1, Math.max(1, noteWidth - 4), Math.min(2, bottom - top));
      ctx.globalAlpha = 1;
    }

    // Translucent keyboard stays at the bottom of the screen.
    const bed = ctx.createLinearGradient(0, keyboardTop, 0, height);
    bed.addColorStop(0, "rgba(38, 45, 64, 0.82)");
    bed.addColorStop(1, "rgba(8, 12, 22, 0.72)");
    ctx.fillStyle = bed;
    ctx.fillRect(0, keyboardTop, width, KEY_HEIGHT);

    for (const key of whiteKeys) {
      const rect = keyRect(key.midi, keyboardTop);
      const active = activeKeys.has(key.midi);
      const gradient = ctx.createLinearGradient(0, keyboardTop, 0, height);
      if (active) {
        gradient.addColorStop(0, "rgba(125, 239, 224, 0.95)");
        gradient.addColorStop(1, "rgba(167, 211, 229, 0.82)");
      } else {
        gradient.addColorStop(0, "rgba(245, 247, 252, 0.84)");
        gradient.addColorStop(1, "rgba(194, 203, 220, 0.76)");
      }
      ctx.fillStyle = gradient;
      ctx.fillRect(rect.x + 0.5, rect.y, Math.max(1, rect.w - 1), rect.h);
      ctx.strokeStyle = "rgba(75, 85, 105, 0.65)";
      ctx.lineWidth = 0.7;
      ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
    }

    for (let midi = minMidi; midi <= maxMidi; midi++) {
      if (!isBlack(midi)) continue;
      const rect = keyRect(midi, keyboardTop);
      if (!rect) continue;
      const active = activeKeys.has(midi);
      const gradient = ctx.createLinearGradient(0, keyboardTop, 0, keyboardTop + rect.h);
      if (active) {
        gradient.addColorStop(0, "rgba(126, 235, 224, 0.98)");
        gradient.addColorStop(1, "rgba(39, 119, 126, 0.92)");
      } else {
        gradient.addColorStop(0, "rgba(48, 56, 75, 0.96)");
        gradient.addColorStop(1, "rgba(5, 8, 16, 0.96)");
      }
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.roundRect(rect.x, rect.y, rect.w, rect.h, [0, 0, 4, 4]);
      ctx.fill();
      ctx.strokeStyle = "rgba(5, 8, 16, 0.9)";
      ctx.stroke();
    }

    ctx.fillStyle = "rgba(183, 172, 255, 0.9)";
    ctx.shadowColor = "#a99bff";
    ctx.shadowBlur = 10;
    ctx.fillRect(0, keyboardTop - 1, width, 2);
    ctx.shadowBlur = 0;
  }

  function frame() {
    draw();
    if (enabled && songActive && (leadInActive || (!master.paused && !master.ended))) {
      raf = requestAnimationFrame(frame);
    } else {
      raf = 0;
    }
  }

  function startFrames() {
    if (!raf && enabled && songActive && (leadInActive || (!master.paused && !master.ended))) {
      raf = requestAnimationFrame(frame);
    }
  }

  function stopFrames() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    draw();
  }

  function updateVisibility() {
    const visible = enabled && songActive;
    canvas.classList.toggle("is-visible", visible);
    if (visible && !master.paused && !master.ended) startFrames();
    else stopFrames();
  }

  master.addEventListener("play", () => {
    leadInActive = false;
    startFrames();
  });
  master.addEventListener("pause", stopFrames);
  master.addEventListener("ended", stopFrames);
  master.addEventListener("timeupdate", draw);
  master.addEventListener("seeking", draw);
  master.addEventListener("seeked", draw);
  window.addEventListener("resize", resize, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopFrames();
    else if (!master.paused && !master.ended) startFrames();
  });

  resize();
  window.fromStartPianoVisualizer = {
    setSongActive(value) {
      songActive = Boolean(value);
      if (!songActive) leadInActive = false;
      updateVisibility();
    },
    setEnabled(value) {
      enabled = Boolean(value);
      if (!enabled) leadInActive = false;
      updateVisibility();
    },
    startLeadIn(milliseconds = 2500) {
      if (!enabled || !songActive) return;
      leadInSeconds = Math.max(0, Number(milliseconds) / 1000 || 2.5);
      leadInStartedAt = performance.now();
      leadInActive = true;
      canvas.classList.add("is-visible");
      startFrames();
    },
    cancelLeadIn() {
      leadInActive = false;
      stopFrames();
      if (enabled && songActive) {
        ctx.clearRect(0, 0, width, height);
        canvas.classList.add("is-visible");
      }
    },
    setNotes(newNotes) {
      notes = buildNotes(newNotes);

      if (!notes.length) {
        songActive = false;
        updateVisibility();
        return;
      }

      const keyMapResult = buildKeyMap(notes);
      whiteKeys = keyMapResult.whiteKeys;
      keyMap = keyMapResult.keyMap;
      minMidi = keyMapResult.minMidi;
      maxMidi = keyMapResult.maxMidi;

      if (enabled && songActive && !master.paused && !master.ended) {
        startFrames();
      }
    }
  };
})();
