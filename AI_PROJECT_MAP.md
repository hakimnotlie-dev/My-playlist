# My Playlist — AI Project Map

> Snapshot analyzed: GitHub repository `hakimnotlie-dev/My-playlist`, default branch `main`.
> This document is a navigation aid, not a substitute for inspecting the current source before edits.
> No repository files were changed to create this document.

## 1. Project overview

A personal music-player website deployed through GitHub Pages. The application is primarily a single-page implementation in `index.html`, with external lyric files, generated embedded lyric data, and large generated JavaScript audio payloads.

The repository snapshot contains:
- `index.html` — approximately 351 KB, 6,832 lines in the inspected snapshot.
- `LRC lyric/embedded-lrc.js` — approximately 52.8 KB; generated/bundled LRC data.
- Eight `.lrc` files under `LRC lyric/`.
- Eight song audio entries under `songs/`, including large MP3 and embedded JavaScript payloads.
- Covers and artist artwork.
- `README.txt` — project usage, feature notes, and maintenance instructions.

## 2. Repository structure

```text
My-playlist/
├── .github/workflows/static.yml
├── LRC lyric/
│   ├── embedded-lrc.js
│   ├── mysong1.lrc ... mysong8.lrc
│   ├── update-embedded-lrc.ps1
│   └── watch-embedded-lrc.ps1
├── _review-temp/
│   └── temporary review videos
├── artists/
│   ├── PUT_ARTIST_COVERS_HERE.txt
│   ├── Yonkagor.webp
│   └── ngọt.jpg
├── cover/
│   └── cover1.jpg ... cover8.jpg
├── decoration/
│   ├── DC1.png
│   └── DC2.png
├── lyrics/
│   ├── song1.txt
│   ├── song1 trans.txt
│   ├── mysong2.txt
│   ├── mysong7.txt
│   └── song8.txt
├── songs/
│   ├── embedded-audio-1.js ... embedded-audio-8.js
│   ├── mysong1.mp3 ... mysong8.mp3
│   └── PUT_AUDIO_FILES_HERE.txt
├── embedded-audio-7.js
├── embedded-audio-8.js
├── index.html
├── README.txt
├── mysong7.mp3
├── mysong8.mp3
└── watch-lrc-updates.bat
```

The tree also shows root-level `embedded-audio-7.js` and `embedded-audio-8.js` matching the corresponding files in `songs/` by Git blob SHA in the inspected snapshot. Confirm current hashes before assuming they remain identical.

## 3. Main application: `index.html`

The file contains the page markup, extensive CSS, playlist data, and most application JavaScript. It is not a simple HTML shell. Avoid treating it as a disposable generated file.

Important landmarks from the inspected snapshot:

| Approx. lines | Area | Useful symbols |
|---:|---|---|
| 1–679 | Document head and CSS | Global theme, layout, player, lyric panels, effects |
| 680–683 | Script loading | QR library, bundled LRC data, application script |
| 685 onward | Playlist data | `const playlist = [...]` |
| 920–1070 | Song persistence/removal | `restoreRemovedSongs`, `saveRemovedSongSources`, `qrFindPlaylistEntryRange`, `removeSongFromPlaylist` |
| 1081 onward | Playlist order persistence | `playlistOrderStorageKey`, `restorePlaylistOrder`, `savePlaylistOrder` |
| 1354–1451 | Background lyric and lyric UI preferences | `clearBackgroundLyric`, `setLyricsPopUpEnabled`, `setLyricsMode` |
| 3568–3710 | Lyrics panel geometry | position, size, resize and drag helpers |
| 4148–4510 | Themes, vinyl, track palette, artist helpers | `applySongTheme`, `buildVinylDisc`, `applyTrackPalette` |
| 4517–4605 | Audio setup and playback | `initializeAudioAnalyser`, `prepareAudioPlayback`, `getAudioSource`, `playAudio`, `autoplayCurrentTrack` |
| 4690–5207 | Lyric editor, parsing, persistence and loading | `parseLyricsInput`, `writeLyricsToIndexFile`, `loadLyricsForSong` |
| 5211–5634 | Lyric rendering and synchronization | `renderLyrics`, `updateLyricsView`, `updateBackgroundLyric`, `updateLyrics`, `startLyricSync`, `stopLyricSync` |
| 5802 onward | Playlist card and vinyl interactions | playlist movement, floating cards/covers |
| 6504–6550 | Audio lifecycle events | `play`, `pause`, `ended`, `timeupdate` |
| 6690–6829 | Added-song export | `qrExportAddedSongs` and file-writing helpers |

Line numbers can shift. Search for function names rather than relying on line numbers alone.

## 4. Audio architecture

- Playlist entries are declared in `index.html` and point to song audio paths such as `songs/mysongN.mp3`.
- The README describes separate embedded-audio JavaScript bundles loaded on demand for direct `file://` use.
- `getAudioSource(song)` is a key place to inspect. In the inspected source, it constructs a script path of the form `songs/embedded-audio-N.js` based on the song path.
- `playAudio()` and `autoplayCurrentTrack()` are central playback entry points.
- The audio element's lifecycle is connected to UI and lyrics through event listeners near the end of the script.
- Do not read or rewrite the multi-megabyte audio bundle files unless the requested task truly requires their payload.

## 5. Lyrics architecture

There are two lyric views (original and translation), with file-backed lyric paths configured on playlist entries.

- External timed lyric files live in `LRC lyric/`.
- `LRC lyric/embedded-lrc.js` stores bundled copies for local-file fallback. Its `window.embeddedLyricLrc` object maps filenames to Base64-encoded lyric text.
- `loadLyricsForSong()` chooses the appropriate source and loads lyrics.
- `parseLyricsInput()` parses editor input.
- `renderLyrics()` builds the visible lyric representation.
- `updateLyricsView()` updates line/word highlighting.
- `updateBackgroundLyric()` handles timed background popup lyrics.
- `updateLyrics()`, `updateLyricsWhilePlaying()`, `startLyricSync()`, and `stopLyricSync()` coordinate synchronization.
- Audio `timeupdate`, `play`, `pause`, and `ended` listeners are near lines 6504–6550 in the inspected snapshot.
- README notes: standard LRC is line-synced and estimates word timing between line timestamps; Enhanced LRC supplies per-word timestamps. In Enhanced LRC, spaces separate word entities; adjacent timed fragments without a space are grouped into one word.
- The PowerShell scripts under `LRC lyric/` update/watch the embedded LRC bundle. Read them before changing the lyric build workflow.

## 6. Browser storage and file-writing behavior

The README describes several browser-persisted features:
- Playlist order is saved in browser storage.
- Edited lyrics are saved separately per song and lyric view.
- Lyrics panel positions and sizes are saved.
- Added songs are stored in IndexedDB in the current browser profile.
- The app includes a browser folder-export workflow that can write audio, embedded audio scripts, images, lyrics, and update `index.html` when the user explicitly chooses a project folder.

Relevant functions include `restorePlaylistOrder`, `savePlaylistOrder`, `getLyricsStorageKey`, `writeLyricsToIndexFile`, and `qrExportAddedSongs`.

Treat all file-writing/export flows as high risk. Never invoke or modify them as part of an unrelated task.

## 7. Deployment

- GitHub Pages workflow: `.github/workflows/static.yml`.
- README describes publishing from the `main` branch root.
- Paths and filename capitalization matter because GitHub Pages hosting is case-sensitive.
- The repository contains large media assets; avoid unnecessary asset changes or full repository downloads when focused source inspection is sufficient.

## 8. Recommended task routing

| User task | Start by inspecting |
|---|---|
| Enhanced LRC drift/highlighting | `renderLyrics`, `updateLyricsView`, `getLyricRowEnd`, `updateBackgroundLyric`, `updateLyrics`, sync loop, audio events |
| Audio not loading | playlist `src`, `getAudioSource`, `playAudio`, embedded audio script loader |
| Song add/remove/reorder | playlist array, removal helpers, order persistence, export helpers |
| Lyrics edit/save | `parseLyricsInput`, lyric storage helpers, `writeLyricsToIndexFile`, `loadLyricsForSong` |
| Lyric panel layout | lyric panel CSS, `setLyricsPanelPosition`, `setLyricsPanelSize`, drag/resize setup |
| Theme/visual effect | `applySongTheme`, `applyTrackPalette`, exact CSS selector and associated DOM logic |

## 9. Indexing recommendations

When configuring Continue or another coding agent:
- Include source files: `index.html`, `README.txt`, `LRC lyric/*.js`, `LRC lyric/*.ps1`, `LRC lyric/*.lrc`, `lyrics/*`, and `.github/workflows/*`.
- Exclude generated/binary-heavy files from semantic indexing where possible:
  - `songs/embedded-audio-*.js`
  - root `embedded-audio-*.js`
  - `*.mp3`, `*.mp4`, `*.jpg`, `*.jpeg`, `*.png`, `*.webp`
  - large temporary review assets under `_review-temp/`
- Do not exclude `index.html` just because it is large. Instead, use symbol search and focused context retrieval.
- Rebuild/refresh the index after meaningful source changes.

## 10. Snapshot caveat

This map was generated from the repository's `main` branch snapshot inspected on 2026-12-07. Local uncommitted changes may differ. Always inspect the user's current working tree before editing, and never assume GitHub `main` is identical to the local copy.
