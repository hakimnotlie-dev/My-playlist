QR MUSIC PLAYER — STARTER PROJECT

1. Put your audio files in the songs/ folder.
2. Edit the playlist array near the bottom of index.html to list each song and its cover image.
   Put cover images in the cover/ folder and set the matching path in the cover property.
   Example:
   { title: "My Song", artist: "Artist Name", src: "songs/my-song.mp3", cover: "cover/my-song.jpg" }
   Each song automatically uses a two-color gradient sampled from its cover.
   The cover property is optional; songs without it show the music-note placeholder.
   Artist cards appear above the tracklist. By default, portrait files in artists/ use
   the artist name in lowercase with spaces replaced by hyphens and a .jpg extension.
   For different filenames or formats, add the artist name and image path to the
   artistCovers object below the playlist in index.html. Yonkagor's existing image is
   configured there as artists/Yonkagor.webp. If no artist image is found, the song
   cover is used instead.
   Scroll below the player to browse playlist cards with each song's cover, title,
   and artist. Selecting a card loads the track without starting playback. Popping a
   card or its cover out leaves the current song playing. To add a song manually, copy
   a playlist entry and update its title, artist, audio path, and
   cover path. Put the audio in songs/ and its cover in cover/. For a new artist,
   place their portrait in artists/ and add its path to artistCovers.
   Click a song's details to select it. Drag a song card outside the playlist to move it
   freely; its playlist slot and song name read Blank until you drag the card back into
   the list.
   Drag cards onto one another to reorder the playlist. Double-click a playlist card
   to pop out the whole card; double-click its cover to pop out the sleeve. The sleeve
   moves independently, and double-clicking a floating card body repeats its pop
   animation. Click a sleeve to eject its record. Several records can be out at once;
   dropping one on the turntable slides the playing record aside instead of returning it
   to its sleeve. Drag an ejected record onto its sleeve to put it away. The player has no
   separate sleeve beside the turntable. The page uses a neutral theme until a record is on the
   turntable, then switches to that song's theme; removing the record restores the neutral
   theme. Set `coverAsPageBackground: true` on a playlist entry to use its cover as the
   full-page background while that record is on the turntable. Drag song cards onto one
   another to reorder the playlist. The reordered list is
   saved in this browser. The record stays on the platter when paused. A tonearm swings
   onto the record during playback and parks when paused. Enable Auto-next to start each
   following song automatically (wrapping to the first track at the end), or use Random to
   immediately play a different random track.
   Ambient effects are track-specific: drag the rain-swept leaves on the first track
   or any floating shape on the heart-themed track to move them around. The third
   track uses a milky white and rosy pink palette. After the final song ends, use the
   Autoplay playlist button to start again from the first song.
   The neutral player uses a blue gradient and hides the song and artist labels. "Silly plan"
   keeps a blue gradient, adds watercolor-paper texture only while it is active, and uses
   cover-sampled blue, pink, and green splashes with one sparse, oversized, pale
   cloud-shadow overlay above the page content.
   The fourth song, "So Long," has larger flickering, star-shaped gold stars, a burst
   of three fast star-shaped shooting stars following one path with long fading trails,
   and a smaller, raised gold train with seven straight, joined blue cars, warm-lit
   windows and headlights, a complete locomotive head, gold lower trim, and
   spinning wheels passing very slowly once
   every two minutes along a smaller straight track in the background.
   Reduced-motion settings disable movement.
   Audio is preloaded to reduce startup wait.
   The Original lyrics and Translation panels can each be moved by dragging anywhere
   except their controls, and resized from the bottom-right handle (or with arrow keys
   after focusing it); their positions and sizes are saved in this browser. Use each
   panel's Edit button to paste plain text or LRC. Standard line-synced LRC uses
   [00:12.50] Your lyric line. In Enhanced LRC, <timestamps> mark line/word/syllable
   starts, while [timestamp] ends the previous lyric line. For example:
   <00:12.50>Your <00:12.80>word followed by
   [00:14.00]<00:14.00>Next line. This allows adjacent main and parenthesized side
   lines to overlap without shifting either timestamp. Select Apply to preview it. Edited
   lyrics are saved separately in this browser for each song. Use Write to index.html
   to choose the project file
   and embed that lyric version in the selected song's playlist entry. This clears
   that lyric type's external file reference so the embedded lyrics load on future
   visits. Only songs already listed in the file can be written this way.
   Standard LRC highlights by line and estimates word timing between line timestamps.
   Enhanced LRC word timestamps provide precise word-by-word highlighting. Lyrics
   brighten during playback and dim again when paused; plain-text lyrics do not sync.
   Lyrics are hidden by default. Use the Show lyrics menu to choose the original,
   translation, both, or neither; each panel's × button closes it, and closing one
   while both are shown leaves the other open. Manual choices are saved in this
   browser. Unspoken words stay dim; words brighten as they are sung.
   Choose Original only in Show lyrics to display the main lyric panel. Turn Pop Up
   on while playing a song with timed lyrics to show separate words over the background.
   Each LRC-timed word is its own element, arranged in reading order from left to
   right and wrapping from top to bottom, with small random offsets and extra
   spacing to keep the line readable. Words use a brighter version of the song's
   accent color, make one smooth rise-and-settle animation when they appear, then
   gently drift up and down while their bright blue color subtly shifts. Fragments
   of the same word share an aligned baseline and move together, while the lyric
   panel keeps complete words readable. The background calls out each Enhanced-LRC
   fragment at its own timestamp. The fragments stay close together as the complete
   word gently grows during its timed hold. The setting is saved in this browser; the toggle is disabled for songs without
   a timed lyric file. An explicit [timestamp] ends the preceding line; when an
   explicit end is unavailable, existing same-lane timing fallback is used. Main and
   side lyrics do not cut each other off.
   Parenthesized LRC runs appear as a distinct side-lyric lane. Main and side
   lyrics follow their own timestamps, so overlapping lines can play together in
   both the lyric panel and the background popup.
   In Enhanced LRC, spaces separate word entities; adjacent timed fragments without
   a space are grouped as one word.
   Original timed lyrics for the eight playlist songs are stored in
   `LRC lyric/mysong1.lrc` through `LRC lyric/mysong8.lrc` and linked from the
   matching playlist entries. Direct `file://` pages use the bundled
   `LRC lyric/embedded-lrc.js`, so browser file-read restrictions do not remove
   lyric timing. After editing an LRC file, run
   `powershell -ExecutionPolicy Bypass -File "LRC lyric\update-embedded-lrc.ps1"`
   to refresh that bundle. When served over HTTP, the linked LRC files load directly.
   The first song's translation is stored in
   `lyrics/linger-in-the-rain-translation.txt`. Configure file-backed lyrics with
   `lyricsFile` and `translatedLyricsFile` in a playlist entry. Browser edits take
   precedence over linked files on HTTP pages. The first two songs have built-in
   lyrics as a fallback, but those copies are not automatically synced with the LRC
   files.
   Other songs can use `lyrics` and `translatedLyrics` arrays. The saved files are
   plain text. Add LRC timestamps such as `[00:12.50] Your lyric line` to sync
   lines accurately; every line needs a timestamp for consistent highlighting.
3. The player supports two ways to play:
   - Run `py -m http.server 8000` from this folder and open http://localhost:8000.
   - Open index.html directly. Each selected track loads a separate MP3 embedded
     script from songs/ only when needed, keeping the initial JavaScript small.
4. To share the player with GitHub Pages:
   - Create a GitHub repository and add the contents of this folder to its root
     (index.html, songs/, cover/, artists/, lyrics/, and LRC lyric/).
   - In the repository, open Settings > Pages, choose deployment from a branch,
     select the main branch and root folder, then save.
   - Once GitHub Pages finishes publishing, open the URL it provides. The repository
     file viewer is not the player; use the Pages website URL to listen and share.
   Keep filenames and capitalization exactly as they are because published paths are
   case-sensitive. The website and its audio files will be public to anyone with the URL.
5. Open the published website and use the Share / QR button to copy its URL,
   view its QR code, or download the QR code as a PNG.

Notes:
- Use audio files you own or have permission to distribute.
- Phones usually require the listener to tap Play; browsers commonly block autoplay with sound.
- Keep filenames simple (letters, numbers, hyphens) and match capitalization exactly.


6. Add Song button (new):
   Use + Add song to import audio, a song cover, an artist picture, and optional
   original/translated lyric text files. Imported items are stored in this browser
   using IndexedDB and restored on later visits in the same browser profile. They
   are not automatically written into the project's songs/, cover/, artists/, or
   lyrics/ folders and are not automatically uploaded to GitHub Pages. Browser
   security requires an explicit folder permission workflow for writing project
   files; keep a backup of this project before using any future folder-export tool.


SHARING ADDED SONGS
1. Open index.html from the extracted project folder.
2. Add songs with + Add song.
3. Click Save to project and choose this same project folder.
4. The player writes MP3s, embedded audio scripts, covers, artist pictures, lyrics, and updates index.html.
5. Share the entire project folder or upload all its contents to GitHub.
Folder export requires a Chromium browser that supports the File System Access API.
