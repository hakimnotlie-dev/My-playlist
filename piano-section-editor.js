(function () {
  "use strict";

  const panel = document.getElementById("fromTheStartModes");
  const sourceNotes = window.pianoNotes;
  const piano = window.fromTheStartPiano;
  const master = document.getElementById("audio");

  if (!panel || !Array.isArray(sourceNotes) || sourceNotes.length === 0 || !piano) {
    return;
  }

  const DURATION = sourceNotes.reduce((max, note) => Math.max(max, Number(note.endTime) || 0), 0);
  const DEFAULT_RANGE_END = Math.min(30, DURATION);
  const EPSILON = 1e-6;
  const MAX_HISTORY = 200;
  const PITCH_COLORS = [
    "#9a91ff", "#7ccdf4", "#75ddd1", "#a9df91", "#efd27e", "#f1ad83",
    "#ed96b8", "#c19df4", "#89aff5", "#7edce8", "#addb91", "#e8a6d4"
  ];
  const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

  let nextId = 1;
  const source = sourceNotes.map(note => Object.assign({}, note, { id: nextId++ }));
  let working = source.map(note => Object.assign({}, note));
  let selected = new Set();
  let rangeStart = 0;
  let rangeEnd = DEFAULT_RANGE_END;
  let hoverId = null;
  let past = [];
  let future = [];
  let playhead = null;
  let preview = null;
  let layout = null;
  let drag = null;
  let rubber = null;
  let cssWidth = 0;
  let cssHeight = 0;
  let dpr = 1;
  let drawQueued = false;

  const dialog = document.createElement("dialog");
  dialog.id = "pianoSectionEditorDialog";
  dialog.className = "pse-dialog";
  dialog.innerHTML = `
    <div class="pse">
      <header class="pse__head">
        <div>
          <span class="pse__eyebrow">Cover Studio · Piano</span>
          <h2>Piano Section Editor</h2>
          <p>${working.length} notes · generated cover ${formatTime(DURATION)}</p>
        </div>
        <button class="pse__close" type="button" data-close aria-label="Close section editor">×</button>
      </header>

      <div class="pse__notice">
        <strong>Audio limitation</strong>
        <p>The cover audio is a pre-rendered WAV. The project's MIDI conversion
           (<code>midi-parser.js</code>) writes note data only; there is no audio
           re-renderer, and <code>piano-engine.js</code> plays the existing WAV.
           “Regenerate section” rebuilds <strong>note data for the selected range
           only</strong>. It does not re-render or splice the WAV, so deleted notes
           remain in the cover audio until a section audio renderer is added.</p>
      </div>

      <section class="pse__range" aria-label="Section range">
        <label class="pse__field">Start (s)
          <input type="number" data-start min="0" step="0.01">
        </label>
        <label class="pse__field">End (s)
          <input type="number" data-end min="0" step="0.01">
        </label>
        <button type="button" data-set-start>Set start to playhead</button>
        <button type="button" data-set-end>Set end to playhead</button>
        <button type="button" data-reset-range>Reset 0–30s</button>
        <output class="pse__range-out" data-range-out></output>
      </section>

      <div class="pse__roll-wrap" data-roll-wrap>
        <canvas class="pse__roll" data-roll aria-label="Piano roll for the selected section"></canvas>
        <div class="pse__hint">Drag the timeline to choose a range. Click a note to select it, Shift-click to toggle, or drag empty space to rubber-band. Delete removes selected notes.</div>
      </div>

      <div class="pse__toolbar" role="toolbar" aria-label="Section editor actions">
        <button type="button" data-preview>Preview notes</button>
        <button type="button" data-delete>Delete selected</button>
        <button type="button" data-undo>Undo</button>
        <button type="button" data-redo>Redo</button>
        <button type="button" data-select-all>Select all in range</button>
        <button type="button" data-clear-selection>Clear selection</button>
        <button type="button" data-rebuild>Regenerate section (notes)</button>
        <span class="pse__spacer"></span>
        <button type="button" data-export-js>Export JS</button>
        <button type="button" data-export-json>Export JSON</button>
      </div>

      <p class="pse__message" data-message role="status" aria-live="polite"></p>
      <p class="pse__status" data-status aria-live="polite"></p>
    </div>
  `;
  document.body.appendChild(dialog);

  const rollCanvas = dialog.querySelector("[data-roll]");
  const rollWrap = dialog.querySelector("[data-roll-wrap]");
  const ctx = rollCanvas.getContext("2d");
  const startInput = dialog.querySelector("[data-start]");
  const endInput = dialog.querySelector("[data-end]");
  const rangeOut = dialog.querySelector("[data-range-out]");
  const messageEl = dialog.querySelector("[data-message]");
  const statusEl = dialog.querySelector("[data-status]");
  const previewButton = dialog.querySelector("[data-preview]");
  const deleteButton = dialog.querySelector("[data-delete]");
  const undoButton = dialog.querySelector("[data-undo]");
  const redoButton = dialog.querySelector("[data-redo]");
  const selectAllButton = dialog.querySelector("[data-select-all]");
  const clearSelectionButton = dialog.querySelector("[data-clear-selection]");
  const rebuildButton = dialog.querySelector("[data-rebuild]");
  const exportJsButton = dialog.querySelector("[data-export-js]");
  const exportJsonButton = dialog.querySelector("[data-export-json]");
  const setStartButton = dialog.querySelector("[data-set-start]");
  const setEndButton = dialog.querySelector("[data-set-end]");
  const resetRangeButton = dialog.querySelector("[data-reset-range]");

  if (!master) {
    setStartButton.disabled = true;
    setEndButton.disabled = true;
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function formatTime(seconds) {
    if (!Number.isFinite(seconds)) return "—";
    const minutes = Math.floor(seconds / 60);
    const remaining = seconds - minutes * 60;
    return `${minutes}:${remaining.toFixed(2).padStart(5, "0")}`;
  }

  function formatTick(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remaining = seconds - minutes * 60;
    if (remaining < 10) return `${minutes}:${remaining.toFixed(1).padStart(4, "0")}`;
    return `${minutes}:${Math.round(remaining)}`;
  }

  function midiName(midi) {
    return `${NOTE_NAMES[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`;
  }

  function niceStep(span, target) {
    const raw = span / target;
    const power = Math.pow(10, Math.floor(Math.log10(raw)));
    const candidates = [1, 2, 2.5, 5, 10].map(value => value * power);
    return candidates.find(value => value >= raw) || raw;
  }

  function cleanNote(note) {
    return {
      track: note.track,
      channel: note.channel,
      midi: note.midi,
      velocity: note.velocity,
      startTime: note.startTime,
      endTime: note.endTime
    };
  }

  function cleanNotes(notes, integerVelocity) {
    return notes.map(note => {
      const clean = cleanNote(note);
      const v = Number(note.velocity) || 0;
      clean.velocity = integerVelocity ? Math.round(v) : v / 127;
      return clean;
    });
  }

  function snapshot() {
    return working.map(note => Object.assign({}, note));
  }

  function sameNotes(left, right) {
    if (left.length !== right.length) return false;
    for (let i = 0; i < left.length; i++) {
      const a = left[i];
      const b = right[i];
      if (a.id !== b.id ||
        a.track !== b.track ||
        a.channel !== b.channel ||
        a.midi !== b.midi ||
        a.velocity !== b.velocity ||
        a.startTime !== b.startTime ||
        a.endTime !== b.endTime) {
        return false;
      }
    }
    return true;
  }

  function publish() {
    window.pianoNotes = working.map(cleanNote);
  }

  function setMessage(text) {
    messageEl.textContent = text;
  }

  function syncRangeInputs() {
    startInput.value = rangeStart.toFixed(2);
    endInput.value = rangeEnd.toFixed(2);
  }

  function updateRangeOut() {
    rangeOut.textContent = `Range ${formatTime(rangeStart)} → ${formatTime(rangeEnd)} (${(rangeEnd - rangeStart).toFixed(2)}s)`;
  }

  function setRange(start, end) {
    if (preview) stopPreview();

    let nextStart = Number(start);
    let nextEnd = Number(end);

    if (!Number.isFinite(nextStart)) nextStart = rangeStart;
    if (!Number.isFinite(nextEnd)) nextEnd = rangeEnd;

    nextStart = clamp(nextStart, 0, DURATION);
    nextEnd = clamp(nextEnd, 0, DURATION);

    if (nextEnd < nextStart) {
      const swap = nextStart;
      nextStart = nextEnd;
      nextEnd = swap;
    }

    if (nextEnd - nextStart < 0.1) {
      if (nextEnd < DURATION) nextEnd = Math.min(DURATION, nextStart + 0.1);
      else nextStart = Math.max(0, nextEnd - 0.1);
    }

    rangeStart = nextStart;
    rangeEnd = nextEnd;

    syncRangeInputs();
    updateRangeOut();
    updateStatus();
    requestDraw();
  }

  function updateStatus() {
    const inRange = working.filter(note => note.startTime < rangeEnd && note.endTime > rangeStart);
    const fullyInRange = working.filter(note =>
      note.startTime >= rangeStart - EPSILON && note.endTime <= rangeEnd + EPSILON);

    statusEl.textContent =
      `Range ${formatTime(rangeStart)}–${formatTime(rangeEnd)} · ` +
      `${working.length} total notes · ${inRange.length} in range ` +
      `(${fullyInRange.length} fully inside) · ${selected.size} selected · ` +
      `Undo ${past.length} / Redo ${future.length}`;

    deleteButton.disabled = selected.size === 0;
    previewButton.disabled = inRange.length === 0;
    rebuildButton.disabled = fullyInRange.length === 0;
    selectAllButton.disabled = inRange.length === 0;
    undoButton.disabled = past.length === 0;
    redoButton.disabled = future.length === 0;
  }

  function selectOnly(id) {
    selected = new Set(id === undefined || id === null ? [] : [id]);
  }

  function toggleSelection(id) {
    if (selected.has(id)) selected.delete(id);
    else selected.add(id);
  }

  function selectAllInRange() {
    selected = new Set(
      working
        .filter(note => note.startTime < rangeEnd && note.endTime > rangeStart)
        .map(note => note.id)
    );
  }

  function clearSelection() {
    selected = new Set();
  }

  function pruneSelection() {
    const ids = new Set(working.map(note => note.id));
    selected = new Set([...selected].filter(id => ids.has(id)));
  }

  function applyEdit(message, mutate) {
    if (preview) stopPreview();

    const before = snapshot();
    const after = mutate(before);

    if (sameNotes(before, after)) {
      setMessage(`${message} Nothing changed.`);
      return;
    }

    past.push(before);
    if (past.length > MAX_HISTORY) past.shift();
    future.length = 0;

    working = after;
    publish();
    pruneSelection();
    updateStatus();
    requestDraw();
    setMessage(message);
  }

  function deleteSelected() {
    if (!selected.size) {
      setMessage("Select one or more notes first.");
      return;
    }

    const ids = new Set(selected);
    const removed = working.filter(note => ids.has(note.id)).length;
    if (!removed) {
      pruneSelection();
      return;
    }

    applyEdit(
      `Deleted ${removed} note(s). Undo restores them.`,
      notes => notes.filter(note => !ids.has(note.id))
    );
  }

  function rebuildSection() {
    const inRange = note =>
      note.startTime >= rangeStart - EPSILON && note.endTime <= rangeEnd + EPSILON;
    const sourceCount = source.filter(note => inRange(note)).length;
    const boundaryCount = working.filter(note =>
      !inRange(note) && note.startTime < rangeEnd && note.endTime > rangeStart).length;

    if (!sourceCount) {
      setMessage("No notes are fully inside the selected range.");
      return;
    }

    applyEdit(
      `Rebuilt ${sourceCount} source note(s) in range. ` +
      `${boundaryCount} partially overlapping note(s) were preserved.`,
      notes => {
        const kept = notes.filter(note => !inRange(note));
        const rebuilt = source.filter(note => inRange(note)).map(note => Object.assign({}, note));
        return kept.concat(rebuilt).sort((a, b) => a.startTime - b.startTime || a.midi - b.midi);
      }
    );
  }

  function undo() {
    if (!past.length) {
      setMessage("Nothing to undo.");
      return;
    }
    if (preview) stopPreview();
    future.push(snapshot());
    working = past.pop().map(note => Object.assign({}, note));
    publish();
    pruneSelection();
    updateStatus();
    requestDraw();
    setMessage("Undo.");
  }

  function redo() {
    if (!future.length) {
      setMessage("Nothing to redo.");
      return;
    }
    if (preview) stopPreview();
    past.push(snapshot());
    working = future.pop().map(note => Object.assign({}, note));
    publish();
    pruneSelection();
    updateStatus();
    requestDraw();
    setMessage("Redo.");
  }

  function schedulePreviewNote(actx, masterGain, note, noteStart, noteEnd, when) {
    const start = when + (noteStart - rangeStart);
    const duration = Math.max(0.08, noteEnd - noteStart);
    const peak = 0.16 * Math.max(0.1, Math.min(1, Number(note.velocity) || 0.5));
    const frequency = 440 * Math.pow(2, (note.midi - 69) / 12);

    const osc = actx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(frequency, start);

    const gain = actx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  function tickPreview() {
    if (!preview) return;

    const elapsed = preview.ctx.currentTime - preview.startCtx;
    if (elapsed >= preview.endCtx - preview.startCtx) {
      playhead = rangeEnd;
      stopPreview(false);
      requestDraw();
      return;
    }

    playhead = Math.min(rangeEnd, rangeStart + Math.max(0, elapsed));
    requestDraw();
    preview.raf = requestAnimationFrame(tickPreview);
  }

  function stopPreview(resetPlayhead) {
    if (!preview) return;

    if (preview.raf) cancelAnimationFrame(preview.raf);
    if (preview.ctx && preview.ctx.close) preview.ctx.close().catch(() => {});

    preview = null;
    if (resetPlayhead !== false) playhead = null;
    previewButton.textContent = "Preview notes";
    previewButton.setAttribute("aria-pressed", "false");
    requestDraw();
  }

  function startPreview() {
    if (preview) stopPreview();

    const notes = working.filter(note => note.startTime < rangeEnd && note.endTime > rangeStart);
    if (!notes.length) {
      setMessage("No notes in the selected range.");
      return;
    }

    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) {
      setMessage("This browser does not support the synth preview.");
      return;
    }

    const actx = new AudioContext();
    if (actx.state === "suspended") actx.resume();

    const masterGain = actx.createGain();
    masterGain.gain.value = 0.12;
    masterGain.connect(actx.destination);

    const startCtx = actx.currentTime + 0.12;
    notes.forEach(note => {
      const noteStart = Math.max(rangeStart, note.startTime);
      const noteEnd = Math.min(rangeEnd, note.endTime);
      if (noteEnd > noteStart) {
        schedulePreviewNote(actx, masterGain, note, noteStart, noteEnd, startCtx);
      }
    });

    preview = {
      ctx: actx,
      startCtx,
      endCtx: startCtx + (rangeEnd - rangeStart),
      raf: 0
    };

    previewButton.textContent = "Stop preview";
    previewButton.setAttribute("aria-pressed", "true");
    setMessage(`Synth preview of ${notes.length} note(s). This is a preview, not the cover audio.`);
    tickPreview();
  }

  function computeLayout() {
    const width = cssWidth;
    const height = cssHeight;
    const top = 28;
    const gutter = 46;
    const contentHeight = Math.max(1, height - top - 4);
    const contentWidth = Math.max(1, width - gutter);
    const rangeNotes = working.filter(note => note.startTime < rangeEnd && note.endTime > rangeStart);

    let minMidi = rangeNotes.length ? Math.min(...rangeNotes.map(note => note.midi)) : 50;
    let maxMidi = rangeNotes.length ? Math.max(...rangeNotes.map(note => note.midi)) : 72;
    minMidi = Math.max(21, minMidi - 2);
    maxMidi = Math.min(108, maxMidi + 2);

    const rowHeight = contentHeight / (maxMidi - minMidi + 1);
    const span = rangeEnd - rangeStart;
    const timeToX = time => gutter +
      ((clamp(time, rangeStart, rangeEnd) - rangeStart) / span) * contentWidth;
    const midiToY = midi => top +
      (1 - (midi - minMidi) / (maxMidi - minMidi)) * contentHeight;

    return {
      width,
      height,
      top,
      gutter,
      contentWidth,
      contentHeight,
      minMidi,
      maxMidi,
      rowHeight,
      timeToX,
      midiToY,
      rangeNotes
    };
  }

  function noteRect(note) {
    const current = layout;
    const x1 = current.timeToX(note.startTime);
    const x2 = current.timeToX(note.endTime);
    const y = current.midiToY(note.midi);
    const height = Math.max(3, current.rowHeight * 0.78);
    return {
      x: x1,
      y: y - height / 2,
      w: Math.max(2, x2 - x1),
      h: height
    };
  }

  function roundedRect(x, y, width, height, radius) {
    const r = Math.max(0, Math.min(radius, width / 2, height / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + width - r, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + r);
    ctx.lineTo(x + width, y + height - r);
    ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
    ctx.lineTo(x + r, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function draw() {
    if (!ctx || !cssWidth || !cssHeight) return;

    layout = computeLayout();
    const current = layout;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, current.width, current.height);
    ctx.fillStyle = "#080b13";
    ctx.fillRect(0, 0, current.width, current.height);

    ctx.fillStyle = "rgba(255,255,255,0.035)";
    ctx.fillRect(0, 0, current.width, current.top);

    ctx.strokeStyle = "rgba(160,175,215,0.18)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, current.top + 0.5);
    ctx.lineTo(current.width, current.top + 0.5);
    ctx.stroke();

    const step = niceStep(rangeEnd - rangeStart, 8);
    ctx.font = "10px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";

    for (let time = Math.ceil(rangeStart / step) * step; time < rangeEnd; time += step) {
      const x = Math.round(current.timeToX(time)) + 0.5;
      ctx.strokeStyle = "rgba(140,160,200,0.10)";
      ctx.beginPath();
      ctx.moveTo(x, current.top);
      ctx.lineTo(x, current.height);
      ctx.stroke();

      ctx.fillStyle = "rgba(190,200,225,0.62)";
      ctx.fillText(formatTick(time), Math.min(current.width - 36, x + 4), current.top / 2);
    }

    ctx.textAlign = "right";
    for (let midi = current.minMidi; midi <= current.maxMidi; midi++) {
      const y = Math.round(current.midiToY(midi)) + 0.5;
      const isOctave = midi % 12 === 0;
      ctx.strokeStyle = isOctave ? "rgba(160,175,215,0.20)" : "rgba(140,160,200,0.075)";
      ctx.beginPath();
      ctx.moveTo(current.gutter, y);
      ctx.lineTo(current.width, y);
      ctx.stroke();

      if (isOctave) {
        ctx.fillStyle = "rgba(190,200,225,0.62)";
        ctx.fillText(midiName(midi), current.gutter - 7, y);
      }
    }

    for (const note of current.rangeNotes) {
      const rect = noteRect(note);
      const isSelected = selected.has(note.id);
      const isHovered = hoverId === note.id;
      const velocity = clamp(Number(note.velocity) || 0.5, 0, 1);

      ctx.globalAlpha = 0.55 + velocity * 0.45;
      ctx.fillStyle = PITCH_COLORS[note.midi % 12];
      roundedRect(rect.x + 1, rect.y, Math.max(2, rect.w - 2), rect.h, Math.min(4, rect.h / 2));
      ctx.fill();
      ctx.globalAlpha = 1;

      if (isSelected || isHovered) {
        ctx.strokeStyle = isSelected ? "#ffffff" : "rgba(255,255,255,0.85)";
        ctx.lineWidth = isSelected ? 1.6 : 1;
        roundedRect(
          rect.x - 1,
          rect.y - 1,
          Math.max(3, rect.w + 2),
          rect.h + 2,
          Math.min(5, (rect.h + 2) / 2)
        );
        ctx.stroke();
      }
    }

    if (rubber) {
      const x1 = Math.min(rubber.x1, rubber.x2);
      const x2 = Math.max(rubber.x1, rubber.x2);
      const y1 = Math.min(rubber.y1, rubber.y2);
      const y2 = Math.max(rubber.y1, rubber.y2);
      ctx.fillStyle = "rgba(169,155,255,0.18)";
      ctx.fillRect(x1, y1, x2 - x1, y2 - y1);
      ctx.strokeStyle = "rgba(190,180,255,0.9)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
    }

    if (playhead !== null && playhead >= rangeStart && playhead <= rangeEnd) {
      const x = Math.round(current.timeToX(playhead)) + 0.5;
      ctx.strokeStyle = "rgba(255,255,255,0.9)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, current.top);
      ctx.lineTo(x, current.height);
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(x - 2, current.top - 8, 4, 8);
    }

    if (!current.rangeNotes.length) {
      ctx.fillStyle = "rgba(210,220,245,0.7)";
      ctx.font = "13px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(
        "No notes in this range",
        current.gutter + current.contentWidth / 2,
        current.top + current.contentHeight / 2
      );
    }
  }

  function requestDraw() {
    if (drawQueued) return;
    drawQueued = true;
    requestAnimationFrame(() => {
      drawQueued = false;
      draw();
    });
  }

  function resizeCanvas() {
    const rect = rollCanvas.getBoundingClientRect();
    const nextWidth = Math.max(1, Math.floor(rect.width));
    const nextHeight = Math.max(1, Math.floor(rect.height));
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);

    if (nextWidth === cssWidth && nextHeight === cssHeight && nextDpr === dpr) return;

    cssWidth = nextWidth;
    cssHeight = nextHeight;
    dpr = nextDpr;
    rollCanvas.width = Math.round(cssWidth * dpr);
    rollCanvas.height = Math.round(cssHeight * dpr);
    draw();
  }

  function getPointer(event) {
    const rect = rollCanvas.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top
    };
  }

  function timeFromX(x) {
    if (!layout) return rangeStart;
    return rangeStart + ((x - layout.gutter) / layout.contentWidth) * (rangeEnd - rangeStart);
  }

  function hitNote(x, y) {
    if (!layout) return null;
    for (let i = working.length - 1; i >= 0; i--) {
      const note = working[i];
      if (note.endTime <= rangeStart || note.startTime >= rangeEnd) continue;
      const rect = noteRect(note);
      if (x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h) {
        return note;
      }
    }
    return null;
  }

  function notesInRect(x1, y1, x2, y2) {
    const left = Math.min(x1, x2);
    const right = Math.max(x1, x2);
    const top = Math.min(y1, y2);
    const bottom = Math.max(y1, y2);
    const hits = [];

    for (const note of working) {
      if (note.endTime <= rangeStart || note.startTime >= rangeEnd) continue;
      const rect = noteRect(note);
      if (rect.x < right && rect.x + rect.w > left && rect.y < bottom && rect.y + rect.h > top) {
        hits.push(note.id);
      }
    }

    return hits;
  }

  rollCanvas.addEventListener("pointerdown", event => {
    if (event.button !== 0) return;

    const point = getPointer(event);
    rollCanvas.setPointerCapture(event.pointerId);
    const hovered = hitNote(point.x, point.y);
    hoverId = hovered ? hovered.id : null;

    if (point.y < layout.top) {
      drag = {
        type: "range",
        startX: point.x,
        side: Math.abs(point.x - layout.timeToX(rangeStart)) <= Math.abs(point.x - layout.timeToX(rangeEnd))
          ? "start"
          : "end",
        moved: false
      };
      rollCanvas.style.cursor = "ew-resize";
      return;
    }

    const note = hitNote(point.x, point.y);
    if (note) {
      if (event.shiftKey) toggleSelection(note.id);
      else selectOnly(note.id);
      drag = { type: "none" };
      updateStatus();
      requestDraw();
      return;
    }

    drag = {
      type: "rubber",
      x1: point.x,
      y1: point.y,
      x2: point.x,
      y2: point.y,
      base: new Set(selected),
      adding: event.shiftKey,
      moved: false
    };
    rollCanvas.style.cursor = "crosshair";
  });

  rollCanvas.addEventListener("pointermove", event => {
    const point = getPointer(event);

    if (!drag) {
      const note = hitNote(point.x, point.y);
      const nextHover = note ? note.id : null;
      if (nextHover !== hoverId) {
        hoverId = nextHover;
        requestDraw();
      }
      rollCanvas.style.cursor = note
        ? "pointer"
        : (point.y < layout.top ? "ew-resize" : "crosshair");
      return;
    }

    if (drag.type === "range") {
      if (Math.abs(point.x - drag.startX) > 2) drag.moved = true;
      if (!drag.moved) return;

      let time = clamp(timeFromX(point.x), 0, DURATION);

      if (drag.side === "start") {
        if (time > rangeEnd) {
          rangeStart = rangeEnd;
          rangeEnd = time;
        } else {
          rangeStart = time;
        }
      } else if (time < rangeStart) {
        rangeEnd = rangeStart;
        rangeStart = time;
      } else {
        rangeEnd = time;
      }

      if (rangeEnd - rangeStart < 0.1) {
        if (drag.side === "start") rangeStart = Math.max(0, rangeEnd - 0.1);
        else rangeEnd = Math.min(DURATION, rangeStart + 0.1);
      }

      syncRangeInputs();
      updateRangeOut();
      updateStatus();
      requestDraw();
      return;
    }

    if (drag.type === "rubber") {
      if (Math.hypot(point.x - drag.x1, point.y - drag.y1) > 2) drag.moved = true;
      if (!drag.moved) return;

      drag.x2 = point.x;
      drag.y2 = point.y;

      const hits = notesInRect(drag.x1, drag.y1, point.x, point.y);
      selected = drag.adding
        ? new Set([...drag.base, ...hits])
        : new Set(hits);

      updateStatus();
      requestDraw();
    }
  });

  function endDrag(event) {
    if (!drag) return;

    if (drag.type === "rubber") {
      const point = getPointer(event);
      if (!drag.moved) {
        selected = new Set();
      } else {
        const hits = notesInRect(drag.x1, drag.y1, point.x, point.y);
        selected = drag.adding
          ? new Set([...drag.base, ...hits])
          : new Set(hits);
      }
    }

    drag = null;
    rubber = null;
    rollCanvas.style.cursor = "default";
    updateStatus();
    requestDraw();
  }

  rollCanvas.addEventListener("pointerup", endDrag);
  rollCanvas.addEventListener("pointercancel", endDrag);

  rollCanvas.addEventListener("pointerleave", () => {
    if (drag) return;
    if (hoverId !== null) {
      hoverId = null;
      requestDraw();
    }
  });

  startInput.addEventListener("change", () => {
    const value = Number(startInput.value);
    if (!Number.isFinite(value)) {
      setMessage("Enter a valid time in seconds.");
      syncRangeInputs();
      return;
    }
    setRange(value, rangeEnd);
  });

  endInput.addEventListener("change", () => {
    const value = Number(endInput.value);
    if (!Number.isFinite(value)) {
      setMessage("Enter a valid time in seconds.");
      syncRangeInputs();
      return;
    }
    setRange(rangeStart, value);
  });

  setStartButton.addEventListener("click", () => {
    if (!master) return;
    const time = clamp(Number(master.currentTime) || 0, 0, DURATION);
    if (time < rangeEnd - 0.05) setRange(time, rangeEnd);
    else setRange(Math.max(0, time - 5), time);
    setMessage(`Start set to ${formatTime(time)}.`);
  });

  setEndButton.addEventListener("click", () => {
    if (!master) return;
    const time = clamp(Number(master.currentTime) || 0, 0, DURATION);
    if (time > rangeStart + 0.05) setRange(rangeStart, time);
    else setRange(time, Math.min(DURATION, time + 5));
    setMessage(`End set to ${formatTime(time)}.`);
  });

  resetRangeButton.addEventListener("click", () => {
    setRange(0, DEFAULT_RANGE_END);
    setMessage("Range reset to the first 30 seconds.");
  });

  previewButton.addEventListener("click", () => {
    if (preview) stopPreview();
    else startPreview();
  });

  deleteButton.addEventListener("click", deleteSelected);
  undoButton.addEventListener("click", undo);
  redoButton.addEventListener("click", redo);
  selectAllButton.addEventListener("click", () => {
    selectAllInRange();
    updateStatus();
    requestDraw();
    setMessage("Selected every note in the range.");
  });
  clearSelectionButton.addEventListener("click", () => {
    clearSelection();
    updateStatus();
    requestDraw();
  });
  rebuildButton.addEventListener("click", rebuildSection);

  exportJsButton.addEventListener("click", () => {
    const data = cleanNotes(working, false);
    download(
      "from-the-start-notes-edited.js",
      `window.pianoNotes = ${JSON.stringify(data, null, 2)};\n`,
      "text/javascript;charset=utf-8"
    );
    setMessage(`Exported ${data.length} notes as JS. Replace from-the-start.js with this file to apply.`);
  });

  exportJsonButton.addEventListener("click", () => {
    const data = cleanNotes(working, true);
    download(
      "from-the-start-notes-edited.json",
      `${JSON.stringify(data, null, 2)}\n`,
      "application/json"
    );
    setMessage(`Exported ${data.length} notes as JSON with 0–127 MIDI velocities (matching midi-parser.js).`);
  });

  function download(filename, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  dialog.addEventListener("keydown", event => {
    const target = event.target;
    const typing = target && (
      target.tagName === "INPUT" ||
      target.tagName === "TEXTAREA" ||
      target.tagName === "SELECT"
    );
    if (typing) return;

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
      event.preventDefault();
      if (event.shiftKey) redo();
      else undo();
      return;
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "y") {
      event.preventDefault();
      redo();
      return;
    }

    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      deleteSelected();
      return;
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "a") {
      event.preventDefault();
      selectAllInRange();
      updateStatus();
      requestDraw();
      setMessage("Selected every note in the range.");
    }
  });

  dialog.querySelector("[data-close]").addEventListener("click", () => dialog.close());

  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });

  dialog.addEventListener("close", () => {
    stopPreview();
  });

  function openEditor() {
    if (dialog.open) return;
    stopPreview();
    syncRangeInputs();
    updateRangeOut();
    updateStatus();
    dialog.showModal();
    requestAnimationFrame(() => {
      resizeCanvas();
      draw();
    });
  }

  const editorBar = document.createElement("div");
  editorBar.className = "cover-player__editorbar";
  const editorButton = document.createElement("button");
  editorButton.type = "button";
  editorButton.className = "cover-player__editor";
  editorButton.textContent = "Piano Section Editor";
  editorButton.addEventListener("click", openEditor);
  const editorHint = document.createElement("span");
  editorHint.textContent = "Select a section, edit notes, preview, export";
  editorBar.append(editorButton, editorHint);
  panel.querySelector(".cover-player__main").insertAdjacentElement("afterend", editorBar);

  window.pianoSectionEditor = {
    open: openEditor,
    close: () => dialog.close(),
    getStatus: () => statusEl.textContent,
    getTotal: () => working.length,
    getSelected: () => selected.size,
    getRange: () => [rangeStart, rangeEnd],
    getMessage: () => messageEl.textContent,
    selectAll: selectAllInRange,
    deleteSelected,
    undo,
    redo,
    rebuild: rebuildSection,
    setRange,
    notes: () => cleanNotes(working)
  };

  new ResizeObserver(resizeCanvas).observe(rollWrap);
  window.addEventListener("resize", resizeCanvas, { passive: true });
})();