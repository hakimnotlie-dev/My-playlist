function qrNextSongNumber(sourceText) {
  let highest = 0;
  for (const match of sourceText.matchAll(/songs\/mysong(\d+)\.mp3/gi)) highest = Math.max(highest, Number(match[1]));
  return highest + 1;
}
