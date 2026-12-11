function initializeFirstSongUmbrella(getCurrentSong, audio, firstSongSource) {
  let firstSongUmbrella = null;
  function isFirstSongPlaying() {
    const song = getCurrentSong();
    return Boolean(song && song.src === firstSongSource && !audio.paused && !audio.ended);
  }
  function positionFirstSongUmbrella(umbrella, x, y) {
    const open = umbrella.classList.contains("open");
    const width = open
      ? Math.max(138, Math.min(190, window.innerWidth * 0.16))
      : Math.max(72, Math.min(100, window.innerWidth * 0.08));
    const height = open ? width * 116 / 128 : width * 2;
    const handleAnchorX = open ? 48 / 128 : 16 / 64;
    const handleAnchorY = open ? 93 / 116 : 93 / 112;
    const leftOffset = width * handleAnchorX;
    const rightOffset = width * (1 - handleAnchorX);
    const topOffset = height * handleAnchorY;
    const bottomOffset = height * (1 - handleAnchorY);
    umbrella.style.left = Math.max(leftOffset, Math.min(window.innerWidth - rightOffset, x)) + "px";
    umbrella.style.top = Math.max(topOffset, Math.min(window.innerHeight - bottomOffset, y)) + "px";
  }
  function hideFirstSongUmbrella() {
    if (!firstSongUmbrella) return;
    const umbrella = firstSongUmbrella;
    firstSongUmbrella = null;
    umbrella.classList.remove("visible", "open");
    window.setTimeout(() => umbrella.remove(), 240);
  }
  function openFirstSongUmbrella() {
    if (!firstSongUmbrella || firstSongUmbrella.classList.contains("open")) return;
    const umbrella = firstSongUmbrella;
    const x = parseFloat(umbrella.style.left);
    const y = parseFloat(umbrella.style.top);
    umbrella.classList.add("open");
    positionFirstSongUmbrella(umbrella, x, y);
    umbrella.setAttribute("aria-expanded", "true");
    umbrella.setAttribute("aria-label", "Open umbrella; double-click to close and put it away");
  }
  function showFirstSongUmbrella(x, y) {
    const umbrella = document.createElement("button");
    umbrella.type = "button";
    umbrella.id = "closedUmbrella";
    umbrella.setAttribute("aria-expanded", "false");
    umbrella.setAttribute("aria-label", "Closed umbrella; click to open");
    const windDirection = Math.random() < 0.5 ? -1 : 1;
    umbrella.style.setProperty("--wind-lean", windDirection > 0 ? "3.2deg" : "-3.2deg");
    umbrella.style.setProperty("--wind-rebound", windDirection > 0 ? "-1.4deg" : "1.4deg");
    umbrella.style.setProperty("--wind-drift", windDirection > 0 ? "20px" : "-20px");
    umbrella.innerHTML = `<svg class="umbrella-folded" viewBox="0 0 64 112" aria-hidden="true">
      <path d="M32 7 24 17 21 50l-5 22 16-12 16 12-5-22-3-33Z" fill="#f5c64c" stroke="#a64a50" stroke-width="2.8" stroke-linejoin="round"/>
      <path d="M32 9 25 17 21 50l11 10 11-10-4-33Z" fill="#f08b4d"/>
      <path d="M32 8v75M24 17l8 43 8-43M21 50l11 10 16-10M18 60l-2 12 16-12 16 12-2-12" fill="none" stroke="#b53f4b" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M32 72v20c0 11-16 12-16 1" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>
      <path d="M32 72v20c0 11-16 12-16 1" fill="none" stroke="#8daed2" stroke-width="1.6" stroke-linecap="round"/>
    </svg>
    <svg class="umbrella-open" viewBox="0 0 128 116" aria-hidden="true">
      <defs>
        <linearGradient id="openUmbrellaCanopy" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#ffe681"/>
          <stop offset=".52" stop-color="#ffd05b"/>
          <stop offset="1" stop-color="#efa34f"/>
        </linearGradient>
        <clipPath id="openUmbrellaClip">
          <path d="M8 61C15 31 35 14 64 10c29 4 49 21 56 51Q107 54 96 62Q85 54 74 62Q64 54 54 62Q43 54 32 62Q20 54 8 61Z"/>
        </clipPath>
      </defs>
      <g class="umbrella-canopy">
        <g clip-path="url(#openUmbrellaClip)">
          <rect x="7" y="9" width="114" height="55" fill="url(#openUmbrellaCanopy)"/>
          <path d="M64 10 8 61h25Z" fill="#f5bd4b"/>
          <path d="m64 10-31 52h22Z" fill="#ffe17a"/>
          <path d="m64 10-10 52h20Z" fill="#ffc94e"/>
          <path d="m64 10 10 52h22Z" fill="#ffe17a"/>
          <path d="m64 10 32 52h24Z" fill="#f5bd4b"/>
          <path d="M8 61C15 31 35 14 64 10c29 4 49 21 56 51Q107 54 96 62Q85 54 74 62Q64 54 54 62Q43 54 32 62Q20 54 8 61Z" fill="#0d2458" opacity=".42"/>
        </g>
        <path d="M8 61C15 31 35 14 64 10c29 4 49 21 56 51Q107 54 96 62Q85 54 74 62Q64 54 54 62Q43 54 32 62Q20 54 8 61Z" fill="none" stroke="#a83c49" stroke-width="3.4" stroke-linejoin="round"/>
        <path d="M64 11 8 61M64 11 32 62M64 11 54 62M64 11 74 62M64 11 96 62M64 11 120 61" fill="none" stroke="#b6414d" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M39 24Q49 15 61 13" fill="none" stroke="#d7eaff" stroke-width="2.5" stroke-linecap="round" opacity=".8"/>
      </g>
      <g class="umbrella-shaft">
        <path d="M64 60v32c0 11-16 12-16 1" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>
        <path d="M64 60v32c0 11-16 12-16 1" fill="none" stroke="#8daed2" stroke-width="1.6" stroke-linecap="round"/>
      </g>
      <g class="umbrella-rain" fill="#d9f5ff" stroke="#6fa9d1" stroke-width="1.5">
        <g class="umbrella-drop" transform="translate(22 61) scale(.4)"><path d="M12 2.2C9.6 6.1 5 10.7 5 15a7 7 0 0 0 14 0c0-4.3-4.6-8.9-7-12.8Z"/><path d="M9.8 13.4c-.5.9-.7 1.6-.7 2.3a2.4 2.4 0 0 0 2.4 2.4" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".85"/></g>
        <g class="umbrella-drop" transform="translate(44 64) scale(.4)"><path d="M12 2.2C9.6 6.1 5 10.7 5 15a7 7 0 0 0 14 0c0-4.3-4.6-8.9-7-12.8Z"/><path d="M9.8 13.4c-.5.9-.7 1.6-.7 2.3a2.4 2.4 0 0 0 2.4 2.4" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".85"/></g>
        <g class="umbrella-drop" transform="translate(84 62) scale(.4)"><path d="M12 2.2C9.6 6.1 5 10.7 5 15a7 7 0 0 0 14 0c0-4.3-4.6-8.9-7-12.8Z"/><path d="M9.8 13.4c-.5.9-.7 1.6-.7 2.3a2.4 2.4 0 0 0 2.4 2.4" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".85"/></g>
        <g class="umbrella-drop" transform="translate(106 60) scale(.4)"><path d="M12 2.2C9.6 6.1 5 10.7 5 15a7 7 0 0 0 14 0c0-4.3-4.6-8.9-7-12.8Z"/><path d="M9.8 13.4c-.5.9-.7 1.6-.7 2.3a2.4 2.4 0 0 0 2.4 2.4" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".85"/></g>
      </g>
    </svg>`;
    umbrella.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      positionFirstSongUmbrella(umbrella, event.clientX, event.clientY);
      openFirstSongUmbrella();
    });
    positionFirstSongUmbrella(umbrella, x, y);
    document.body.appendChild(umbrella);
    firstSongUmbrella = umbrella;
    window.requestAnimationFrame(() => umbrella.classList.add("visible"));
  }
  document.addEventListener("click", event => {
    if (!isFirstSongPlaying()) {
      hideFirstSongUmbrella();
      return;
    }
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    if (target.closest("#closedUmbrella")) {
      openFirstSongUmbrella();
      return;
    }
    if (target.closest("main,button,a,input,select,textarea,[role=button],.track,.lyrics-panel,#floatingTracks,#lyricPopUpLayer")) return;
    if (firstSongUmbrella) openFirstSongUmbrella();
    else showFirstSongUmbrella(event.clientX, event.clientY);
  });
  document.addEventListener("pointermove", event => {
    if (firstSongUmbrella) {
      positionFirstSongUmbrella(firstSongUmbrella, event.clientX, event.clientY);
    }
  });
  document.addEventListener("dblclick", event => {
    const song = getCurrentSong();
    if (!song || song.src !== firstSongSource || !firstSongUmbrella) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target && target.closest("main,button,a,input,select,textarea,[role=button],.track,.lyrics-panel,#floatingTracks,#lyricPopUpLayer")
      && !target.closest("#closedUmbrella")) return;
    hideFirstSongUmbrella();
  });
  window.hideFirstSongUmbrella = hideFirstSongUmbrella;
}
