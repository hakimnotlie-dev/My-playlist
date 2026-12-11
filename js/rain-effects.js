function initializeRainEffects(playerUi) {
    const rainCanvas = document.getElementById("rainCanvas");
    const rainContext = rainCanvas.getContext("2d");
    let rainEnabled = false;
    let rainDrops = [];
    const lightningFlash = document.getElementById("lightningFlash");
    let lightningTimer = null;
  
    const uiWaterCanvas = document.getElementById("uiWaterCanvas");
    const uiWaterContext = uiWaterCanvas.getContext("2d");
    let uiWaterDrops = [];
    let uiWaterPooled = [];
    let uiWaterLastSpawn = 0;
  
    function resizeUiWater() {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      uiWaterCanvas.width = window.innerWidth * ratio;
      uiWaterCanvas.height = window.innerHeight * ratio;
      uiWaterCanvas.style.width = window.innerWidth + "px";
      uiWaterCanvas.style.height = window.innerHeight + "px";
      uiWaterContext.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
  
    function spawnUiDroplet(rect) {
      const radius = 1.8 + Math.random() * 4.2;
      const localX = 8 + Math.random() * Math.max(1, rect.width - 16);
      const localY = 8 + Math.random() * Math.min(50, rect.height * 0.18);
      uiWaterDrops.push({
        localX,
        localY,
        x: rect.left + localX,
        y: rect.top + localY,
        radius,
        speed: 22 + Math.random() * 34,
        life: 1,
        age: 0,
        duration: 1.2 + Math.random() * 1.4,
        drift: (Math.random() - 0.5) * 3
      });
    }
  
    function drawUiWater(timestamp) {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      uiWaterContext.setTransform(ratio, 0, 0, ratio, 0, 0);
      uiWaterContext.clearRect(0, 0, window.innerWidth, window.innerHeight);
  
      if (rainEnabled) {
        const rect = playerUi.getBoundingClientRect();
        if (timestamp - uiWaterLastSpawn > 260 + Math.random() * 420) {
          spawnUiDroplet(rect);
          uiWaterLastSpawn = timestamp;
        }
  
        if (uiWaterPooled.length < 18 && Math.random() < 0.008) {
          const localX = 8 + Math.random() * Math.max(1, rect.width - 16);
          const localY = 12 + Math.random() * Math.max(1, rect.height - 24);
          uiWaterPooled.push({
            localX,
            localY,
            radius: 1.2 + Math.random() * 3,
            life: 0.5 + Math.random() * 0.5,
            duration: 5 + Math.random() * 5
          });
        }
  
        uiWaterPooled = uiWaterPooled.filter(drop => {
          drop.duration -= 1 / 60;
          if (drop.duration <= 0) return false;
          const x = rect.left + drop.localX;
          const y = rect.top + drop.localY;
          uiWaterContext.beginPath();
          uiWaterContext.ellipse(x, y, drop.radius * 1.15, drop.radius, 0, 0, Math.PI * 2);
          uiWaterContext.fillStyle = `rgba(225,245,255,${0.22 * drop.life})`;
          uiWaterContext.strokeStyle = `rgba(255,255,255,${0.18 * drop.life})`;
          uiWaterContext.lineWidth = 0.7;
          uiWaterContext.fill();
          uiWaterContext.stroke();
          uiWaterContext.beginPath();
          uiWaterContext.arc(x - drop.radius * 0.25, y - drop.radius * 0.25, drop.radius * 0.25, 0, Math.PI * 2);
          uiWaterContext.fillStyle = `rgba(255,255,255,${0.48 * drop.life})`;
          uiWaterContext.fill();
          return true;
        });
  
        uiWaterDrops = uiWaterDrops.filter(drop => {
          drop.age += 1 / 60;
          drop.life = Math.max(0, 1 - drop.age / drop.duration);
          drop.localY += drop.speed / 60;
          drop.localX += drop.drift / 60;
          if (drop.life <= 0) return false;
          const x = rect.left + drop.localX;
          const y = rect.top + drop.localY;
  
          const trailLength = 28 + drop.radius * 4.8;
          const trailGradient = uiWaterContext.createLinearGradient(
            x,
            y - trailLength,
            x,
            y - drop.radius
          );
          trailGradient.addColorStop(0, `rgba(210,235,255,0)`);
          trailGradient.addColorStop(0.55, `rgba(210,235,255,${0.055 * drop.life})`);
          trailGradient.addColorStop(1, `rgba(255,255,255,${0.16 * drop.life})`);
          uiWaterContext.beginPath();
          uiWaterContext.moveTo(x - drop.radius * 0.38, y - drop.radius * 0.25);
          uiWaterContext.quadraticCurveTo(
            x - drop.radius * 0.16,
            y - trailLength,
            x,
            y - trailLength
          );
          uiWaterContext.quadraticCurveTo(
            x + drop.radius * 0.16,
            y - trailLength,
            x + drop.radius * 0.38,
            y - drop.radius * 0.25
          );
          uiWaterContext.strokeStyle = trailGradient;
          uiWaterContext.lineWidth = 0.8;
          uiWaterContext.stroke();
  
          const gradient = uiWaterContext.createRadialGradient(
            x - drop.radius * 0.35,
            y - drop.radius * 0.35,
            0,
            x,
            y,
            drop.radius
          );
          gradient.addColorStop(0, `rgba(255,255,255,${0.68 * drop.life})`);
          gradient.addColorStop(0.45, `rgba(210,235,255,${0.38 * drop.life})`);
          gradient.addColorStop(1, `rgba(150,195,220,${0.16 * drop.life})`);
          uiWaterContext.beginPath();
          uiWaterContext.moveTo(x, y - drop.radius * 1.8);
          uiWaterContext.bezierCurveTo(
            x - drop.radius * 0.7,
            y - drop.radius * 0.9,
            x - drop.radius,
            y + drop.radius * 0.15,
            x,
            y + drop.radius
          );
          uiWaterContext.bezierCurveTo(
            x + drop.radius,
            y + drop.radius * 0.15,
            x + drop.radius * 0.7,
            y - drop.radius * 0.9,
            x,
            y - drop.radius * 1.8
          );
          uiWaterContext.closePath();
          uiWaterContext.fillStyle = gradient;
          uiWaterContext.fill();
          return y < rect.bottom + 12;
        });
      } else if (uiWaterDrops.length || uiWaterPooled.length) {
        uiWaterDrops = [];
        uiWaterPooled = [];
      }
  
      requestAnimationFrame(drawUiWater);
    }
  
    function scheduleLightning() {
      clearTimeout(lightningTimer);
      if (!rainEnabled) return;
      const delay = 7000 + Math.random() * 17000;
      lightningTimer = setTimeout(() => {
        if (!rainEnabled) return;
        lightningFlash.classList.remove("flash");
        void lightningFlash.offsetWidth;
        lightningFlash.classList.add("flash");
        scheduleLightning();
      }, delay);
    }
  
    function resizeRain() {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      rainCanvas.width = window.innerWidth * ratio;
      rainCanvas.height = window.innerHeight * ratio;
      rainCanvas.style.width = window.innerWidth + "px";
      rainCanvas.style.height = window.innerHeight + "px";
      rainContext.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.min(180, Math.floor(window.innerWidth * window.innerHeight / 9000));
      rainDrops = Array.from({ length: count }, () => createRainDrop(true));
    }
  
    function createRainDrop(initial=false) {
      return {
        x: Math.random() * window.innerWidth,
        y: initial ? Math.random() * window.innerHeight : -30,
        length: 10 + Math.random() * 18,
        speed: 7 + Math.random() * 10,
        drift: -1.5 - Math.random() * 2,
        alpha: 0.12 + Math.random() * 0.28
      };
    }
  
    function drawRain() {
      rainContext.clearRect(0, 0, window.innerWidth, window.innerHeight);
      if (rainEnabled) {
        rainContext.lineWidth = 1;
        for (let i = 0; i < rainDrops.length; i++) {
          const drop = rainDrops[i];
          rainContext.strokeStyle = `rgba(210,235,255,${drop.alpha})`;
          rainContext.beginPath();
          rainContext.moveTo(drop.x, drop.y);
          rainContext.lineTo(drop.x + drop.drift, drop.y + drop.length);
          rainContext.stroke();
          drop.x += drop.drift;
          drop.y += drop.speed;
          if (drop.y > window.innerHeight + 30 || drop.x < -30) {
            rainDrops[i] = createRainDrop();
          }
        }
      }
      requestAnimationFrame(drawRain);
    }
  
    function setRain(enabled) {
      rainEnabled = Boolean(enabled);
      rainCanvas.classList.toggle("active", rainEnabled);
      uiWaterCanvas.classList.toggle("active", rainEnabled);
      document.body.classList.toggle("rainy", rainEnabled);
      if (!rainEnabled) {
        clearTimeout(lightningTimer);
        lightningFlash.classList.remove("flash");
      }
      scheduleLightning();
    }
    window.setRain = setRain;
  
    resizeRain();
    resizeUiWater();
    window.addEventListener("resize", resizeRain);
    window.addEventListener("resize", resizeUiWater);
    drawRain();
    drawUiWater(performance.now());
}
