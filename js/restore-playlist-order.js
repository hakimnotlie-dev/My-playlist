function restorePlaylistOrder() {
  const tracks = document.querySelectorAll('.tracks .track');
  const sortedTracks = Array.from(tracks).sort((a, b) => {
    const indexA = a.getAttribute('data-original-index');
    const indexB = b.getAttribute('data-original-index');
    return indexA - indexB;
  });
  const tracksContainer = document.querySelector('.tracks');
  sortedTracks.forEach(track => {
    tracksContainer.appendChild(track);
  });
}