function isHoiAnBridgeSong(song) {
  return Boolean(song && (song.hoiAnBridgeScene || song.src === "songs/mysong9.mp3"));
}
