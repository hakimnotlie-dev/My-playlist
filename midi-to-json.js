const fs = require('fs');
const path = require('path');

// Argument parsing
const args = process.argv.slice(2);
const inputPathArg = args[0];
const outputPathArg = args[1];
const formatArgIndex = args.indexOf('--format');
const format = formatArgIndex !== -1 ? args[formatArgIndex + 1] : (outputPathArg && outputPathArg.endsWith('.js') ? 'js' : 'json');

// Default paths if no arguments provided
const inputMidiPath = inputPathArg || path.resolve('piano-covers/from-the-start/mysong8_t0010 (1).mid');
const outputJsonPath = outputPathArg || path.resolve('piano-covers/from-the-start/from-the-start.json');

// Read MIDI file
const midiData = fs.readFileSync(inputMidiPath);
// FIX: Use byteOffset and byteLength for DataView to handle Buffer pooling correctly
const dataView = new DataView(midiData.buffer, midiData.byteOffset, midiData.byteLength);

// Parse MIDI header
function parseMidiHeader() {
  // Signature is at offset 0 of the file data
  const chunkType = String.fromCharCode(midiData[0], midiData[1], midiData[2], midiData[3]);
  if (chunkType !== 'MThd') throw new Error(`Invalid MIDI file: Expected MThd chunk, found ${chunkType}`);
  
  const headerLength = dataView.getUint32(4, false);
  const formatType = dataView.getUint16(8, false);
  const trackCount = dataView.getUint16(10, false);
  const ticksPerBeat = dataView.getUint16(12, false);
  
  return { formatType, trackCount, ticksPerBeat, headerLength };
}

const header = parseMidiHeader();
console.log(`MIDI Header: Format ${header.formatType}, Tracks ${header.trackCount}, PPQ ${header.ticksPerBeat}`);

// Robust VLQ parsing (Big-endian 7-bit)
function readVariableLength(currentOffset) {
  let value = 0;
  let length = 0;
  let byte;
  do {
    byte = dataView.getUint8(currentOffset + length);
    value = (value << 7) | (byte & 0x7F);
    length++;
  } while (byte & 0x80);
  return { value, length };
}

const tempoMap = [{ tick: 0, micros: 500000 }];
const notes = [];
let globalOffset = 8 + header.headerLength;

// First pass: collect all tempos across all tracks to build a global tempo map
for (let i = 0; i < header.trackCount; i++) {
  if (globalOffset >= midiData.length) break;
  const trackLength = dataView.getUint32(globalOffset + 4, false);
  let offset = globalOffset + 8;
  const trackEnd = offset + trackLength;
  let currentTick = 0;
  let runningStatus = null;

  while (offset < trackEnd) {
    const delta = readVariableLength(offset);
    currentTick += delta.value;
    offset += delta.length;
    let status = dataView.getUint8(offset);
    if (status < 0x80) { status = runningStatus; } else { offset++; if (status < 0xF0) runningStatus = status; }
    if (status === 0xFF) {
      const type = dataView.getUint8(offset++);
      const length = readVariableLength(offset);
      offset += length.length;
      if (type === 0x51 && length.value === 3) {
        const micros = (dataView.getUint8(offset) << 16) | (dataView.getUint8(offset + 1) << 8) | dataView.getUint8(offset + 2);
        tempoMap.push({ tick: currentTick, micros });
      }
      offset += length.value;
      runningStatus = null;
    } else if (status === 0xF0 || status === 0xF7) {
      const length = readVariableLength(offset);
      offset += length.length + length.value;
      runningStatus = null;
    } else if ((status & 0xF0) === 0x90 || (status & 0xF0) === 0x80) {
      offset += 2;
    } else if ((status & 0xF0) === 0xC0 || (status & 0xF0) === 0xD0) {
      offset += 1;
    } else if ((status & 0xF0) === 0xA0 || (status & 0xF0) === 0xB0 || (status & 0xF0) === 0xE0) {
      offset += 2;
    }
  }
  globalOffset = trackEnd;
}

// Sort and unify tempo map
tempoMap.sort((a, b) => a.tick - b.tick);
const uniqueTempos = [];
for (const t of tempoMap) {
  if (uniqueTempos.length && uniqueTempos[uniqueTempos.length - 1].tick === t.tick) {
    uniqueTempos[uniqueTempos.length - 1] = t;
  } else {
    uniqueTempos.push(t);
  }
}

function tickToSeconds(tick) {
  let totalSeconds = 0;
  let lastTick = 0;
  let currentMicros = 500000;
  for (const tempo of uniqueTempos) {
    if (tempo.tick > tick) break;
    totalSeconds += ((tempo.tick - lastTick) / header.ticksPerBeat) * (currentMicros / 1000000);
    lastTick = tempo.tick;
    currentMicros = tempo.micros;
  }
  totalSeconds += ((tick - lastTick) / header.ticksPerBeat) * (currentMicros / 1000000);
  return totalSeconds;
}

// Second pass: extract notes
globalOffset = 8 + header.headerLength;
for (let i = 0; i < header.trackCount; i++) {
  if (globalOffset >= midiData.length) break;
  const trackLength = dataView.getUint32(globalOffset + 4, false);
  let offset = globalOffset + 8;
  const trackEnd = offset + trackLength;
  let currentTick = 0;
  let runningStatus = null;
  const activeNotes = new Map();

  while (offset < trackEnd) {
    const delta = readVariableLength(offset);
    currentTick += delta.value;
    offset += delta.length;
    let status = dataView.getUint8(offset);
    if (status < 0x80) { status = runningStatus; } else { offset++; if (status < 0xF0) runningStatus = status; }
    const command = status & 0xF0;
    const channel = status & 0x0F;

    if (status === 0xFF) {
      const type = dataView.getUint8(offset++);
      const length = readVariableLength(offset);
      offset += length.length + length.value;
      runningStatus = null;
    } else if (status === 0xF0 || status === 0xF7) {
      const length = readVariableLength(offset);
      offset += length.length + length.value;
      runningStatus = null;
    } else if (command === 0x90 || command === 0x80) {
      const note = dataView.getUint8(offset++);
      const velocity = dataView.getUint8(offset++);
      const isNoteOn = command === 0x90 && velocity > 0;
      const key = `${channel}:${note}`;
    
      if (isNoteOn) {
        if (!activeNotes.has(key)) activeNotes.set(key, []);
        activeNotes.get(key).push({ track: i, channel, midi: note, velocity: velocity / 127, startTick: currentTick });
      } else {
        const queue = activeNotes.get(key);
        if (queue && queue.length > 0) {
          const started = queue.shift();
          notes.push({
            track: started.track,
            channel: started.channel,
            midi: started.midi,
            velocity: started.velocity,
            startTime: tickToSeconds(started.startTick),
            endTime: tickToSeconds(currentTick)
          });
        }
      }
    } else if (command === 0xA0 || command === 0xB0 || command === 0xE0) { offset += 2; }
    else if (command === 0xC0 || command === 0xD0) { offset += 1; }
  }
  globalOffset = trackEnd;
}

notes.sort((a, b) => a.startTime - b.startTime);

if (notes.length !== 478) {
  console.warn(`Note count mismatch: Expected 478, found ${notes.length}`);
}

const outputContent = format === 'js' 
  ? `window.pianoNotes = ${JSON.stringify(notes, null, 2)};`
  : JSON.stringify(notes, null, 2);

fs.writeFileSync(outputJsonPath, outputContent);
console.log(`Successfully generated ${outputJsonPath} with ${notes.length} notes.`);

        

