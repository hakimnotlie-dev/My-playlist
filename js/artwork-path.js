function resolveArtworkPath(path) {
  if (!path) return path;
  try { return new URL(path, document.baseURI).href; }
  catch (_) { return path; }
}
