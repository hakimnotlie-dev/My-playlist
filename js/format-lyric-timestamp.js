function formatLyricTimestamp(seconds, opening, closing) {
  const wholeSeconds = Math.floor(seconds);
  const minutes = Math.floor(wholeSeconds / 60);
  const secs = wholeSeconds % 60;
  return `${opening}${minutes}:${String(secs).padStart(2, '0')}${closing}`;
}