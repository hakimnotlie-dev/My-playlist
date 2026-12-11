function initializeNightSkyStars() {
    const starField = document.createElement("div");
    starField.className = "star-field";
    for (let index = 0; index < 64; index++) {
      const star = document.createElement("span");
      star.className = "sky-star";
      star.style.left = Math.random() * 100 + "%";
      star.style.top = Math.random() * 100 + "%";
      star.style.setProperty("--star-size", (5 + Math.random() * 3).toFixed(2) + "px");
      star.style.setProperty("--twinkle-duration", (2.5 + Math.random() * 4.5).toFixed(2) + "s");
      star.style.setProperty("--twinkle-delay", (-Math.random() * 6).toFixed(2) + "s");
      starField.appendChild(star);
    }
    document.getElementById("nightSky").prepend(starField);
}
