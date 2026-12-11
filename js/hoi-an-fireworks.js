  const hoiAnFireworksLayer = document.getElementById("hoiAnFireworks");
  const hoiAnBackgroundFireworksLayer = document.getElementById("hoiAnBackgroundFireworks");
  const hoiAnFireworkColors = ["#D9AE55", "#B83A32", "#54B7E7", "#58C98B"];
  const hoiAnFireworkShapes = ["heart", "sphere", "star"];
  let hoiAnFireworkTimer = null;
  let hoiAnFireworkShapeIndex = 0;
  function spawnHoiAnFirework(targetX = null, targetY = null, layer = hoiAnFireworksLayer, background = false) {
    if (!layer || !document.body.classList.contains("hoi-an-bridge-theme")) return;
    const burst = document.createElement("span");
    burst.className = "hoi-firework-burst";
    const shape = hoiAnFireworkShapes[hoiAnFireworkShapeIndex++ % hoiAnFireworkShapes.length];
    const burstX = Number.isFinite(targetX) ? targetX : window.innerWidth * (.06 + Math.random() * .88);
    const burstY = Number.isFinite(targetY)
      ? targetY
      : window.innerHeight * (background ? .08 + Math.random() * .34 : .1 + Math.random() * .55);
    burst.dataset.shape = shape;
    burst.style.left = burstX.toFixed(0) + "px";
    burst.style.top = burstY.toFixed(0) + "px";
    burst.style.setProperty("--flight-y", Math.max(0, window.innerHeight - burstY) + "px");
    burst.style.setProperty("--trail-y", Math.max(0, (window.innerHeight - burstY) * .58).toFixed(0) + "px");
    burst.style.setProperty("--firework-color", hoiAnFireworkColors[Math.floor(Math.random() * hoiAnFireworkColors.length)]);
    const flight = document.createElement("i");
    flight.className = "hoi-firework-flight";
    const rocket = document.createElement("i");
    rocket.className = "hoi-firework-rocket";
    flight.appendChild(rocket);
    burst.appendChild(flight);
    layer.appendChild(burst);
    window.setTimeout(() => {
      if (!burst.isConnected) return;
      flight.remove();
      const sparkCount = background ? (shape === "star" ? 10 : 16) : (shape === "star" ? 20 : 24);
      for (let index = 0; index < sparkCount; index++) {
        const angle = (index / sparkCount) * Math.PI * 2;
        let x;
        let y;
        if (shape === "sphere") {
          x = Math.cos(angle) * 118;
          y = Math.sin(angle) * 118;
        } else if (shape === "heart") {
          x = 16 * Math.pow(Math.sin(angle), 3) * 5.2;
          y = -(13 * Math.cos(angle) - 5 * Math.cos(2 * angle) - 2 * Math.cos(3 * angle) - Math.cos(4 * angle)) * 5.2;
        } else {
          const starAngle = -Math.PI / 2 + (index / sparkCount) * Math.PI * 2;
          const radius = index % 2 === 0 ? 132 : 58;
          x = Math.cos(starAngle) * radius;
          y = Math.sin(starAngle) * radius;
        }
        const spark = document.createElement("i");
        spark.className = "hoi-firework-spark";
        spark.style.setProperty("--spark-x", x.toFixed(1) + "px");
        spark.style.setProperty("--spark-y", y.toFixed(1) + "px");
        spark.style.setProperty("--spark-delay", (Math.random() * 0.1).toFixed(2) + "s");
        burst.appendChild(spark);
      }
    }, 570);
    window.setTimeout(() => burst.remove(), 3300);
  }
  let lastHoiAnPointerLaunch = 0;
  document.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0 || !document.body.classList.contains("hoi-an-bridge-theme")) return;
    const now = performance.now();
    if (now - lastHoiAnPointerLaunch < 600) return;
    lastHoiAnPointerLaunch = now;
    spawnHoiAnFirework(event.clientX, event.clientY);
  });
  function syncHoiAnFireworks(enabled) {
    window.clearTimeout(hoiAnFireworkTimer);
    hoiAnFireworkTimer = null;
    if (!enabled || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (hoiAnFireworksLayer) hoiAnFireworksLayer.replaceChildren();
      if (hoiAnBackgroundFireworksLayer) hoiAnBackgroundFireworksLayer.replaceChildren();
      return;
    }
    const scheduleBurst = () => {
      if (!document.body.classList.contains("hoi-an-bridge-theme")) {
        hoiAnFireworkTimer = null;
        return;
      }
      hoiAnFireworkTimer = window.setTimeout(() => {
        hoiAnFireworkTimer = null;
        spawnHoiAnFirework(null, null, hoiAnBackgroundFireworksLayer, true);
        scheduleBurst();
      }, 4000 + Math.random() * 2000);
    };
    scheduleBurst();
  }
