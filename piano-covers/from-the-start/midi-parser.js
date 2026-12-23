const fs = require("fs");
const path = require("path");

const folder = __dirname;
const midiPath = path.join(folder, "mysong8_t0010 (1).mid");

const buffer = fs.readFileSync(midiPath);

let pos = 0;

function readUInt32() {
    const value = buffer.readUInt32BE(pos);
    pos += 4;
    return value;
}

function readUInt16() {
    const value = buffer.readUInt16BE(pos);
    pos += 2;
    return value;
}

function readVLQ(end) {
    let value = 0;
    let byte;

    do {
        if (pos >= end) throw new Error("Unexpected end of MIDI data");
        byte = buffer[pos++];
        value = (value << 7) | (byte & 0x7F);
    } while (byte & 0x80);

    return value;
}

if (buffer.toString("ascii", 0, 4) !== "MThd") {
    throw new Error("Invalid MIDI header");
}

pos = 4;

const headerLength = readUInt32();
const format = readUInt16();
const trackCount = readUInt16();
const division = readUInt16();

if (division & 0x8000) {
    throw new Error("SMPTE MIDI timing is not supported by this parser");
}

if (division === 0) {
    throw new Error("Invalid MIDI PPQ division");
}

pos = 8 + headerLength;

const notes = [];
const tempos = [{ tick: 0, microsecondsPerQuarter: 500000 }];
const unmatchedOn = [];
const unmatchedOff = [];

let parsedTracks = 0;

for (let trackIndex = 0; trackIndex < trackCount; trackIndex++) {
    if (buffer.toString("ascii", pos, pos + 4) !== "MTrk") {
        throw new Error(`Missing MTrk at track ${trackIndex}`);
    }

    pos += 4;

    const trackLength = readUInt32();
    const trackEnd = pos + trackLength;

    if (trackEnd > buffer.length) {
        throw new Error("Track extends beyond MIDI file");
    }

    let tick = 0;
    let runningStatus = null;
    const active = new Map();

    parsedTracks++;

    while (pos < trackEnd) {
        tick += readVLQ(trackEnd);

        let status = buffer[pos];

        if (status < 0x80) {
            if (runningStatus === null) {
                throw new Error("Invalid running status");
            }
            status = runningStatus;
        } else {
            pos++;
            if (status < 0xF0) {
                runningStatus = status;
            }
        }

        if (status === 0xFF) {
            const type = buffer[pos++];
            const length = readVLQ(trackEnd);

            if (pos + length > trackEnd) {
                throw new Error("Invalid MIDI meta event length");
            }

            if (type === 0x51 && length === 3) {
                const tempo =
                    (buffer[pos] << 16) |
                    (buffer[pos + 1] << 8) |
                    buffer[pos + 2];

                if (tempo > 0) {
                    tempos.push({
                        tick,
                        microsecondsPerQuarter: tempo
                    });
                }
            }

            pos += length;
            runningStatus = null;
            continue;
        }

        if (status === 0xF0 || status === 0xF7) {
            const length = readVLQ(trackEnd);

            if (pos + length > trackEnd) {
                throw new Error("Invalid SysEx event length");
            }

            pos += length;
            runningStatus = null;
            continue;
        }

        if (status >= 0xF0) {
            throw new Error(`Unsupported MIDI system event: ${status}`);
        }

        const command = status & 0xF0;
        const channel = status & 0x0F;

        let note;
        let velocity;

        if (command === 0xC0 || command === 0xD0) {
            if (pos >= trackEnd) throw new Error("Incomplete MIDI event");
            pos++;
            continue;
        }

        if (pos + 2 > trackEnd) {
            throw new Error("Incomplete MIDI channel event");
        }

        note = buffer[pos++];
        velocity = buffer[pos++];

        if (note > 127 || velocity > 127) {
            throw new Error("Invalid MIDI data byte");
        }

        const isNoteOn = command === 0x90 && velocity > 0;
        const isNoteOff = command === 0x80 ||
            (command === 0x90 && velocity === 0);

        if (!isNoteOn && !isNoteOff) continue;

        const key = `${trackIndex}:${channel}:${note}`;

        if (isNoteOn) {
            if (!active.has(key)) active.set(key, []);

            active.get(key).push({
                track: trackIndex,
                channel,
                midi: note,
                velocity,
                startTick: tick
            });
        } else {
            const queue = active.get(key);

            if (!queue || queue.length === 0) {
                unmatchedOff.push({ tick, channel, midi: note });
                continue;
            }

            const started = queue.shift();

            notes.push({
                ...started,
                endTick: tick
            });
        }
    }

    if (pos !== trackEnd) {
        throw new Error("MIDI track parsing ended at an invalid position");
    }

    for (const queue of active.values()) {
        unmatchedOn.push(...queue);
    }
}

tempos.sort((a, b) => a.tick - b.tick);

const uniqueTempos = [];

for (const tempo of tempos) {
    if (
        uniqueTempos.length &&
        uniqueTempos[uniqueTempos.length - 1].tick === tempo.tick
    ) {
        uniqueTempos[uniqueTempos.length - 1] = tempo;
    } else {
        uniqueTempos.push(tempo);
    }
}

function tickToSeconds(targetTick) {
    let seconds = 0;
    let previousTick = 0;
    let currentTempo = 500000;

    for (const tempo of uniqueTempos) {
        if (tempo.tick > targetTick) break;

        seconds +=
            ((tempo.tick - previousTick) / division) *
            (currentTempo / 1000000);

        previousTick = tempo.tick;
        currentTempo = tempo.microsecondsPerQuarter;
    }

    seconds +=
        ((targetTick - previousTick) / division) *
        (currentTempo / 1000000);

    return seconds;
}

const events = notes.map(note => ({
    track: note.track,
    channel: note.channel,
    midi: note.midi,
    velocity: note.velocity,
    startTime: tickToSeconds(note.startTick),
    endTime: tickToSeconds(note.endTick)
}));

events.sort((a, b) => a.startTime - b.startTime);

const lastNoteEnd = events.length
    ? Math.max(...events.map(note => note.endTime))
    : 0;

const lastTempoTick = uniqueTempos.length
    ? uniqueTempos[uniqueTempos.length - 1].tick
    : 0;

const midiTimelineEnd = tickToSeconds(
    Math.max(lastNoteEnd ? notes[notes.length - 1].endTick : 0, lastTempoTick)
);

const pitches = events.map(note => note.midi);

console.log("\n=== MIDI PARSER REPORT ===");
console.log({
    format,
    declaredTracks: trackCount,
    parsedTracks,
    division,
    tempoEvents: uniqueTempos.length,
    pairedNotes: events.length,
    unmatchedNoteOns: unmatchedOn.length,
    unmatchedNoteOffs: unmatchedOff.length,
    lowestPitch: pitches.length ? Math.min(...pitches) : null,
    highestPitch: pitches.length ? Math.max(...pitches) : null,
    firstNoteTime: events.length ? events[0].startTime : null,
    lastNoteEnd,
    midiTimelineEnd
});

console.log("\nFirst five notes:");
console.log(events.slice(0, 5));

console.log("\nLast five notes:");
console.log(events.slice(-5));
const jsonPath = path.join(folder, "from-the-start.json");

fs.writeFileSync(
    jsonPath,
    JSON.stringify(events, null, 2),
    "utf8"
);

console.log("\nJSON file created:");
console.log(jsonPath);
console.log("Total exported notes:", events.length);